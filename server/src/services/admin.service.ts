import prisma from '../lib/prisma.js';
import { TenantContext } from '../types/auth.js';
import { thumbnailQueue, emailQueue } from '../lib/queues.js';
import { getRedisClient } from '../lib/redis.js';
import { RoleName } from '@prisma/client';

export interface DeadLetterJobView {
  id: string;
  queue: 'thumbnailQueue' | 'emailQueue';
  name: string;
  failedReason: string;
  attemptsMade: number;
  timestamp: number;
  data: Record<string, unknown>;
}

export interface QueueCounts {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

const emptyQueueCounts = (): QueueCounts => ({
  waiting: 0,
  active: 0,
  completed: 0,
  failed: 0,
  delayed: 0,
});

const normalizeCounts = (raw: Record<string, number>): QueueCounts => ({
  waiting: raw.waiting || 0,
  active: raw.active || 0,
  completed: raw.completed || 0,
  failed: raw.failed || 0,
  delayed: raw.delayed || 0,
});

export class AdminService {
  /**
   * NFR-09: Tenant-scoped Audit Trail (who changed what and when)
   */
  static async listAuditLogs(tenant: TenantContext, limit = 50) {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    return prisma.ticketEvent.findMany({
      where: {
        organisationId: tenant.organisationId,
      },
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            email: true,
            role: { select: { name: true } },
          },
        },
        ticket: {
          select: {
            id: true,
            ticketNumber: true,
            title: true,
            status: true,
            priority: true,
          },
        },
      },
    });
  }

  /**
   * NFR-06: Inspect failed jobs (Dead-Letter Queue) and queue counts scoped to the tenant
   */
  static async listDeadLetterJobs(tenant: TenantContext): Promise<{
    redisAvailable: boolean;
    jobs: DeadLetterJobView[];
    queues: {
      thumbnailQueue: QueueCounts;
      emailQueue: QueueCounts;
    };
  }> {
    if (process.env.NODE_ENV === 'test' && getRedisClient().status !== 'ready') {
      return {
        redisAvailable: false,
        jobs: [],
        queues: {
          thumbnailQueue: emptyQueueCounts(),
          emailQueue: emptyQueueCounts(),
        },
      };
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Redis DLQ timeout')), 1200);
      });

      const [thumbFailed, emailFailed, thumbCounts, emailCounts] = await Promise.race([
        Promise.all([
          thumbnailQueue.getFailed(0, 50),
          emailQueue.getFailed(0, 50),
          thumbnailQueue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed'),
          emailQueue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed'),
        ]),
        timeout,
      ]);

      const formatJobs = (
        jobs: typeof thumbFailed,
        queue: 'thumbnailQueue' | 'emailQueue'
      ): DeadLetterJobView[] =>
        jobs
          .filter((j) => {
            const data = (j.data || {}) as Record<string, unknown>;
            // Enforce strict tenant isolation: never surface unscoped jobs across tenants
            return data.organisationId === tenant.organisationId;
          })
          .map((j) => ({
            id: String(j.id),
            queue,
            name: j.name,
            failedReason: j.failedReason || 'Unknown failure',
            attemptsMade: j.attemptsMade,
            timestamp: j.timestamp,
            data: (j.data || {}) as Record<string, unknown>,
          }));

      return {
        redisAvailable: true,
        jobs: [...formatJobs(thumbFailed, 'thumbnailQueue'), ...formatJobs(emailFailed, 'emailQueue')],
        queues: {
          thumbnailQueue: normalizeCounts(thumbCounts),
          emailQueue: normalizeCounts(emailCounts),
        },
      };
    } catch {
      return {
        redisAvailable: false,
        jobs: [],
        queues: {
          thumbnailQueue: emptyQueueCounts(),
          emailQueue: emptyQueueCounts(),
        },
      };
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }

  /**
   * NFR-06: Replay a dead-letter job back onto its queue
   */
  static async replayDeadLetterJob(
    tenant: TenantContext,
    queueName: string,
    jobId: string
  ): Promise<{ id: string; queue: string; status: 'replayed' }> {
    const queue =
      queueName === 'thumbnailQueue'
        ? thumbnailQueue
        : queueName === 'emailQueue'
        ? emailQueue
        : null;

    if (!queue) {
      throw new Error('ERR_VALIDATION_FAILED: Unknown queue name');
    }

    const job = await queue.getJob(jobId);
    if (!job) {
      throw new Error('NOT_FOUND: Dead-letter job not found');
    }

    const data = (job.data || {}) as Record<string, unknown>;
    if (data.organisationId !== tenant.organisationId) {
      throw new Error('NOT_FOUND: Dead-letter job not found');
    }

    await job.retry();
    return { id: String(job.id), queue: queueName, status: 'replayed' };
  }

  /**
   * Analytics Summary Dashboard (Developer B Batch 2 — tenant-scoped)
   */
  static async getAnalyticsSummary(tenant: TenantContext) {
    const [tickets, technicians] = await Promise.all([
      prisma.ticket.findMany({
        where: { organisationId: tenant.organisationId },
        select: {
          status: true,
          priority: true,
          category: true,
          assignedTechnicianId: true,
        },
      }),
      prisma.user.findMany({
        where: {
          organisationId: tenant.organisationId,
          isActive: true,
          role: { name: RoleName.TECHNICIAN },
        },
        select: { id: true, name: true, email: true },
      }),
    ]);

    const byStatus: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    const workloadMap: Record<string, number> = {};

    for (const t of tickets) {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
      byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
      byCategory[t.category] = (byCategory[t.category] || 0) + 1;
      if (t.assignedTechnicianId && t.status !== 'CLOSED' && t.status !== 'RESOLVED') {
        workloadMap[t.assignedTechnicianId] = (workloadMap[t.assignedTechnicianId] || 0) + 1;
      }
    }

    const totalTickets = tickets.length;
    const resolvedCount = byStatus['RESOLVED'] || 0;
    const closedCount = byStatus['CLOSED'] || 0;
    const openCount = totalTickets - resolvedCount - closedCount;

    return {
      totalTickets,
      openCount,
      resolvedCount,
      closedCount,
      byStatus,
      byPriority,
      byCategory,
      technicianWorkload: technicians.map((tech) => ({
        id: tech.id,
        name: tech.name,
        email: tech.email,
        activeTickets: workloadMap[tech.id] || 0,
      })),
    };
  }
}
