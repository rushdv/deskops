export type RoleName = 'ORGANISATION_ADMIN' | 'TECHNICIAN' | 'RESIDENT';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type TicketStatus =
  | 'NEW'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'RESOLVED'
  | 'CLOSED';

export type CommentVisibility = 'PUBLIC' | 'INTERNAL';

export interface TicketComment {
  id: string;
  ticketId: string;
  organisationId: string;
  authorId: string;
  visibility: CommentVisibility;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    email: string;
    role?: { name: RoleName };
  };
}

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: RoleName;
  organisationId: string;
  organisationName?: string;
  skills?: string[];
  unitLabel?: string;
}

export interface Unit {
  id: string;
  unitNumber: string;
  floor?: string;
}

export interface Property {
  id: string;
  name: string;
  code: string;
  address: string;
  units: Unit[];
}

export interface TechnicianSummary {
  id: string;
  name: string;
  email: string;
  technicianProfile?: {
    phone?: string;
    maxActiveTickets: number;
    skills: { skill: string }[];
  };
}

export interface TicketEvent {
  id: string;
  eventType: string;
  fromStatus?: TicketStatus | null;
  toStatus?: TicketStatus | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
  };
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  isHazard?: boolean;
  property: { id: string; name: string; code: string };
  unit: { id: string; unitNumber: string };
  createdBy: { id: string; name: string; email: string };
  assignedTechnician?: {
    id: string;
    name: string;
    email: string;
    technicianProfile?: {
      skills: { skill: string }[];
    } | null;
  } | null;
  _count?: {
    comments: number;
    attachments: number;
  };
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  events?: TicketEvent[];
}

export interface AuditLogEntry {
  id: string;
  eventType: string;
  fromStatus?: TicketStatus | null;
  toStatus?: TicketStatus | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
    role?: { name: RoleName };
  };
  ticket?: {
    id: string;
    ticketNumber: string;
    title: string;
    status: TicketStatus;
    priority: TicketPriority;
  } | null;
}

export interface QueueCounts {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

export interface DeadLetterJob {
  id: string;
  queue: 'thumbnailQueue' | 'emailQueue';
  name: string;
  failedReason: string;
  attemptsMade: number;
  timestamp: number;
  data: Record<string, unknown>;
}

export interface DeadLetterState {
  redisAvailable: boolean;
  jobs: DeadLetterJob[];
  queues?: {
    thumbnailQueue: QueueCounts;
    emailQueue: QueueCounts;
  };
}

export interface AnalyticsSummary {
  totalTickets: number;
  openCount: number;
  resolvedCount: number;
  closedCount: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
  technicianWorkload: {
    id: string;
    name: string;
    email: string;
    activeTickets: number;
  }[];
}

export interface AttachmentRecord {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: string;
  thumbnailStorageKey?: string | null;
  createdAt?: string;
}

export interface InboundEmailResult {
  action: 'CREATED_TICKET' | 'APPENDED_COMMENT' | string;
  ticketId: string;
  ticketNumber: string;
  commentId?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
}

export interface BackendHealth {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  environment: string;
}

export interface ReadinessStatus {
  status: 'ready' | 'degraded' | string;
  timestamp?: string;
  checks: {
    database: 'up' | 'down' | string;
    redis: 'up' | 'down' | string;
  };
}
