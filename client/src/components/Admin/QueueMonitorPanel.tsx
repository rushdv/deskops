import React from 'react';
import { CheckCircle2, Database, MinusCircle, RotateCcw, Server } from 'lucide-react';
import { DeadLetterState, QueueCounts, ReadinessStatus } from '../../types';

interface QueueMonitorPanelProps {
  dlqState: DeadLetterState;
  readiness: ReadinessStatus | null;
  onReplay: (queueName: string, jobId: string) => Promise<void>;
}

const QueueCard: React.FC<{ title: string; counts?: QueueCounts }> = ({ title, counts }) => {
  const c = counts || { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 };
  return (
    <div className="panel p-5">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <span style={{ fontWeight: 600, fontSize: '14.5px' }}>{title}</span>
        <span className="badge badge-neutral">BullMQ</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '10px', textAlign: 'center' }}>
        {[
          ['Waiting', c.waiting],
          ['Active', c.active],
          ['Completed', c.completed],
          ['Failed', c.failed],
          ['Delayed', c.delayed],
        ].map(([label, val]) => (
          <div
            key={String(label)}
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderRadius: '7px',
              padding: '10px 4px',
            }}
          >
            <div className="tabular-nums" style={{ fontSize: '18px', fontWeight: 700 }}>{val}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const QueueMonitorPanel: React.FC<QueueMonitorPanelProps> = ({
  dlqState,
  readiness,
  onReplay,
}) => {
  const dbUp = readiness ? readiness.checks.database === 'up' : true;
  const redisUp = readiness ? readiness.checks.redis === 'up' : dlqState.redisAvailable;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Live System Readiness */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="panel p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--accent)',
              }}
            >
              <Database size={17} />
            </div>
            <div>
              <div className="text-[14.5px] font-semibold">PostgreSQL Database</div>
              <div className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                Primary relational store &amp; Prisma pool
              </div>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide"
            style={{
              borderColor: dbUp ? 'var(--border-subtle)' : 'var(--danger-border)',
              backgroundColor: dbUp ? 'var(--bg-subtle)' : 'var(--danger-bg)',
              color: dbUp ? 'var(--text-primary)' : 'var(--danger)',
            }}
          >
            {dbUp ? (
              <CheckCircle2 size={13} style={{ color: 'var(--success)' }} />
            ) : (
              <MinusCircle size={13} />
            )}
            <span>{dbUp ? 'OPERATIONAL' : 'DEGRADED'}</span>
          </span>
        </div>

        <div className="panel p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--accent)',
              }}
            >
              <Server size={17} />
            </div>
            <div>
              <div className="text-[14.5px] font-semibold">Redis &amp; BullMQ Broker</div>
              <div className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                3-attempt exponential backoff + idempotent worker
              </div>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: redisUp ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            {redisUp ? (
              <CheckCircle2 size={13} style={{ color: 'var(--success)' }} />
            ) : (
              <MinusCircle size={13} style={{ color: 'var(--text-muted)' }} />
            )}
            <span>{redisUp ? 'OPERATIONAL' : 'OFFLINE'}</span>
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <QueueCard title="thumbnailQueue" counts={dlqState.queues?.thumbnailQueue} />
        <QueueCard title="emailQueue" counts={dlqState.queues?.emailQueue} />
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Dead-Letter Queue (Failed Jobs)</h3>
            <p className="panel-subtitle">Tenant-scoped failed background jobs eligible for manual replay</p>
          </div>
          {readiness?.timestamp && (
            <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Checked {new Date(readiness.timestamp).toLocaleTimeString()}
            </span>
          )}
        </div>

        {dlqState.jobs.length === 0 ? (
          <div style={{ padding: '32px 20px', textAlign: 'center', color: 'var(--success)', fontSize: '13.5px' }}>
            No failed jobs present in the dead-letter queue.
          </div>
        ) : (
          <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {dlqState.jobs.map((job) => (
              <div
                key={`${job.queue}-${job.id}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 14px',
                  border: '1px solid var(--danger-border)',
                  backgroundColor: 'var(--danger-bg)',
                  borderRadius: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '13.5px' }} className="tabular-nums">
                    [{job.queue}] Job #{job.id} &middot; {job.name} (attempts: {job.attemptsMade})
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--danger)', marginTop: '2px' }}>
                    {job.failedReason}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onReplay(job.queue, job.id)}
                  className="btn btn-primary btn-sm"
                >
                  <RotateCcw size={13} />
                  <span>Replay Job</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
