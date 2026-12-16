import React from 'react';
import { AlertTriangle, ShieldCheck, Wrench } from 'lucide-react';
import { TicketPriority, TicketStatus } from '../../types';
import { STATUS_LABELS } from '../../lib/format';

interface StatusIndicatorProps {
  status: TicketStatus;
  variant?: 'plain' | 'chip';
}

const StatusGlyph: React.FC<{ status: TicketStatus }> = ({ status }) => {
  switch (status) {
    case 'NEW':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
          <circle
            cx="8"
            cy="8"
            r="5.5"
            stroke="#64748b"
            strokeWidth="1.5"
            strokeDasharray="2.5 2.5"
          />
        </svg>
      );
    case 'TRIAGED':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="8" cy="8" r="5.5" stroke="#d97706" strokeWidth="1.5" strokeOpacity="0.35" />
          <path d="M8 2.5A5.5 5.5 0 0 1 13.5 8H8V2.5Z" fill="#d97706" />
        </svg>
      );
    case 'ASSIGNED':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="8" cy="8" r="5.5" stroke="#7c3aed" strokeWidth="1.5" strokeOpacity="0.4" />
          <path d="M8 2.5A5.5 5.5 0 0 1 8 13.5V2.5Z" fill="#7c3aed" />
        </svg>
      );
    case 'IN_PROGRESS':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="8" cy="8" r="5.5" stroke="#2563eb" strokeWidth="1.5" strokeOpacity="0.35" />
          <path d="M8 2.5A5.5 5.5 0 1 1 2.5 8H8V2.5Z" fill="#2563eb" />
        </svg>
      );
    case 'ON_HOLD':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="8" cy="8" r="5.5" stroke="#d97706" strokeWidth="1.5" />
          <path d="M6.4 5.75V10.25M9.6 5.75V10.25" stroke="#d97706" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'RESOLVED':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="8" cy="8" r="5.5" stroke="#16a34a" strokeWidth="1.5" />
          <path
            d="M5.5 8.2L7.2 9.9L10.7 6.3"
            stroke="#16a34a"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'CLOSED':
    default:
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="8" cy="8" r="5.5" fill="currentColor" fillOpacity="0.14" stroke="#64748b" strokeWidth="1.4" />
          <path
            d="M5.6 8.1L7.1 9.6L10.4 6.4"
            stroke="#64748b"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  variant = 'plain',
}) => {
  const label = STATUS_LABELS[status];
  const isMuted = status === 'CLOSED';

  if (variant === 'chip') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-subtle)',
          color: isMuted ? 'var(--text-muted)' : 'var(--text-primary)',
        }}
      >
        <StatusGlyph status={status} />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap"
      style={{ color: isMuted ? 'var(--text-muted)' : 'var(--text-primary)' }}
    >
      <StatusGlyph status={status} />
      <span>{label}</span>
    </span>
  );
};

interface PriorityIndicatorProps {
  priority: TicketPriority;
  compact?: boolean;
}

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

const PriorityGlyph: React.FC<{ priority: TicketPriority }> = ({ priority }) => {
  if (priority === 'URGENT') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="12" height="12" rx="3" fill="#dc2626" />
        <path d="M8 4.8V8.7" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" />
        <rect x="7.15" y="10.3" width="1.7" height="1.7" rx="0.5" fill="#ffffff" />
      </svg>
    );
  }

  const activeBars = priority === 'HIGH' ? 3 : priority === 'MEDIUM' ? 2 : 1;
  const activeColor = priority === 'HIGH' ? '#d97706' : priority === 'MEDIUM' ? '#475569' : '#64748b';

  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
      <rect
        x="2.5"
        y="9.5"
        width="2.4"
        height="4"
        rx="0.7"
        fill={activeBars >= 1 ? activeColor : 'currentColor'}
        fillOpacity={activeBars >= 1 ? 1 : 0.2}
      />
      <rect
        x="6.8"
        y="6.2"
        width="2.4"
        height="7.3"
        rx="0.7"
        fill={activeBars >= 2 ? activeColor : 'currentColor'}
        fillOpacity={activeBars >= 2 ? 1 : 0.2}
      />
      <rect
        x="11.1"
        y="3"
        width="2.4"
        height="10.5"
        rx="0.7"
        fill={activeBars >= 3 ? activeColor : 'currentColor'}
        fillOpacity={activeBars >= 3 ? 1 : 0.2}
      />
    </svg>
  );
};

export const PriorityIndicator: React.FC<PriorityIndicatorProps> = ({
  priority,
  compact = false,
}) => {
  const color =
    priority === 'URGENT'
      ? 'var(--danger)'
      : priority === 'HIGH'
        ? 'var(--warning)'
        : priority === 'MEDIUM'
          ? 'var(--text-secondary)'
          : 'var(--text-muted)';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        compact ? 'text-[10.5px]' : 'text-[12px]'
      }`}
      style={{ color }}
      title={`Priority: ${PRIORITY_LABELS[priority]}`}
    >
      <PriorityGlyph priority={priority} />
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
};

export const HazardTag: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-[4px] border font-semibold tracking-[0.04em] whitespace-nowrap ${
      compact ? 'px-1.5 py-0 text-[9.5px]' : 'px-1.5 py-0.5 text-[10.5px]'
    }`}
    style={{
      backgroundColor: 'var(--danger-bg)',
      color: 'var(--danger)',
      borderColor: 'var(--danger-border)',
    }}
  >
    <AlertTriangle size={compact ? 10 : 11} />
    <span>HAZARD</span>
  </span>
);

export const SkillTag: React.FC<{ skill: string }> = ({ skill }) => {
  const isHazard = skill === 'HAZARD';
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap"
      style={{
        borderColor: isHazard ? 'var(--accent-border)' : 'var(--border-subtle)',
        backgroundColor: isHazard ? 'var(--accent-soft)' : 'var(--bg-subtle)',
        color: isHazard ? 'var(--accent)' : 'var(--text-secondary)',
      }}
    >
      {isHazard && <ShieldCheck size={12} className="shrink-0" />}
      <span>{skill}</span>
    </span>
  );
};

export const ClearanceIndicator: React.FC<{ hazardEligible: boolean }> = ({ hazardEligible }) => (
  <span
    className="inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap"
    style={{ color: hazardEligible ? 'var(--text-primary)' : 'var(--text-muted)' }}
  >
    {hazardEligible ? (
      <ShieldCheck size={14} style={{ color: 'var(--success)' }} className="shrink-0" />
    ) : (
      <Wrench size={14} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
    )}
    <span>{hazardEligible ? 'Hazard Eligible' : 'Standard Trade'}</span>
  </span>
);
