import { RoleName, TicketPriority, TicketStatus } from '../types';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  NEW: 'New',
  TRIAGED: 'Triaged',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  ON_HOLD: 'On Hold',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const STATUS_BADGE_CLASS: Record<TicketStatus, string> = {
  NEW: 'badge badge-new',
  TRIAGED: 'badge badge-triaged',
  ASSIGNED: 'badge badge-assigned',
  IN_PROGRESS: 'badge badge-in-progress',
  ON_HOLD: 'badge badge-on-hold',
  RESOLVED: 'badge badge-resolved',
  CLOSED: 'badge badge-closed',
};

export const PRIORITY_COLORS: Record<TicketPriority, string> = {
  LOW: '#64748b',
  MEDIUM: '#2563eb',
  HIGH: '#d97706',
  URGENT: '#dc2626',
};

export const ROLE_LABELS: Record<RoleName, string> = {
  ORGANISATION_ADMIN: 'Organisation Admin',
  TECHNICIAN: 'Field Technician',
  RESIDENT: 'Resident',
};

const HAZARD_KEYWORDS = [
  'damp',
  'gas leak',
  'gas smell',
  'gas hazard',
  'electrical hazard',
  'electrical fire',
  'sparking',
  'exposed wire',
  'hazard',
];

export function detectHazardText(title: string, description: string, category: string): string | null {
  const combined = `${title} ${description} ${category}`.toLowerCase();
  return HAZARD_KEYWORDS.find((kw) => combined.includes(kw)) ?? null;
}

export function formatEventLabel(eventType: string): string {
  const map: Record<string, string> = {
    STATUS_CHANGE: 'Status Updated',
    ASSIGNMENT: 'Technician Assignment',
    COMMENT_ADDED: 'Comment Added',
    TICKET_MERGED: 'Duplicate Ticket Merged',
    ATTACHMENT_ADDED: 'Attachment Uploaded',
  };
  return map[eventType] || eventType.replace(/_/g, ' ');
}

export function summarizeEventMetadata(metadata?: Record<string, unknown> | null): string[] {
  if (!metadata) return [];
  const items: string[] = [];

  if (typeof metadata.reason === 'string' && metadata.reason) {
    items.push(metadata.reason);
  }
  if (typeof metadata.notes === 'string' && metadata.notes) {
    items.push(metadata.notes);
  }
  if (typeof metadata.assignedTechnicianName === 'string') {
    const prefix = metadata.reassigned ? 'Reassigned to' : 'Assigned to';
    items.push(`${prefix} ${metadata.assignedTechnicianName}`);
  }
  if (typeof metadata.assignedPriority === 'string' && typeof metadata.assignedCategory === 'string') {
    items.push(`Triaged as ${metadata.assignedCategory} (${metadata.assignedPriority})`);
  }
  if (Array.isArray(metadata.appliedRules) && metadata.appliedRules.length > 0) {
    items.push(`Rule applied: ${String(metadata.appliedRules[0])}`);
  }
  if (typeof metadata.mergedDuplicateTicketNumber === 'string') {
    items.push(`Merged duplicate ${metadata.mergedDuplicateTicketNumber}`);
  }
  if (typeof metadata.mergedIntoTicketNumber === 'string') {
    items.push(`Merged into ${metadata.mergedIntoTicketNumber}`);
  }
  if (typeof metadata.source === 'string') {
    items.push(`Source: ${metadata.source}`);
  }

  return items;
}

export function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
