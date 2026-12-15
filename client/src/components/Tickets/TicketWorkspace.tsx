import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  GitMerge,
  MessageSquare,
  Paperclip,
  Search,
} from 'lucide-react';
import { RoleName, Ticket, TicketPriority, TicketStatus } from '../../types';
import {
  PRIORITY_COLORS,
  STATUS_BADGE_CLASS,
  STATUS_LABELS,
} from '../../lib/format';

interface TicketWorkspaceProps {
  tickets: Ticket[];
  role: RoleName;
  onSelectTicket: (ticket: Ticket) => void;
  onOpenTriage: (ticket: Ticket) => void;
  onOpenAssign: (ticket: Ticket, isReassign?: boolean) => void;
  onOpenResolve: (ticket: Ticket) => void;
  onOpenMerge: () => void;
  onStatusChange: (ticketId: string, status: TicketStatus, notes?: string) => void;
}

const STATUS_FILTER_OPTIONS: ('ALL' | TicketStatus)[] = [
  'ALL',
  'NEW',
  'TRIAGED',
  'ASSIGNED',
  'IN_PROGRESS',
  'ON_HOLD',
  'RESOLVED',
  'CLOSED',
];

export const TicketWorkspace: React.FC<TicketWorkspaceProps> = ({
  tickets,
  role,
  onSelectTicket,
  onOpenTriage,
  onOpenAssign,
  onOpenResolve,
  onOpenMerge,
  onStatusChange,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TicketStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TicketPriority>('ALL');
  const [hazardOnly, setHazardOnly] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const open = tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED').length;
    const hazards = tickets.filter((t) => t.isHazard).length;
    const awaitingAction = tickets.filter((t) => {
      if (role === 'ORGANISATION_ADMIN') return t.status === 'NEW' || t.status === 'TRIAGED';
      if (role === 'TECHNICIAN') return t.status === 'ASSIGNED' || t.status === 'IN_PROGRESS';
      return t.status === 'RESOLVED';
    }).length;
    const resolved = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;
    return { total: tickets.length, open, hazards, awaitingAction, resolved };
  }, [tickets, role]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (hazardOnly && !t.isHazard) return false;
      if (!q) return true;
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.property.name.toLowerCase().includes(q) ||
        t.unit.unitNumber.toLowerCase().includes(q)
      );
    });
  }, [tickets, search, statusFilter, priorityFilter, hazardOnly]);

  const awaitingLabel =
    role === 'ORGANISATION_ADMIN'
      ? 'Needs Triage / Assign'
      : role === 'TECHNICIAN'
        ? 'Active / Queued'
        : 'Awaiting Confirmation';

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Visible</div>
          <div className="kpi-value tabular-nums">{stats.total}</div>
          <div className="kpi-meta">{stats.open} currently open</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{awaitingLabel}</div>
          <div className="kpi-value tabular-nums">{stats.awaitingAction}</div>
          <div className="kpi-meta">Role action queue</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Safety Hazards</div>
          <div
            className="kpi-value tabular-nums"
            style={{ color: stats.hazards > 0 ? 'var(--danger)' : 'var(--text-primary)' }}
          >
            {stats.hazards}
          </div>
          <div className="kpi-meta">Damp, gas, or electrical</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Resolved &amp; Closed</div>
          <div className="kpi-value tabular-nums">{stats.resolved}</div>
          <div className="kpi-meta">Completed lifecycle</div>
        </div>
      </div>

      <div className="panel">
        <div className="toolbar">
          <div className="toolbar-row">
            <div className="search-wrap">
              <Search size={15} className="search-icon" />
              <input
                ref={searchInputRef}
                type="search"
                className="input search-input pr-8"
                placeholder="Search ticket #, title, property, or unit..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {!search && (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400"
                >
                  /
                </kbd>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <select
                aria-label="Filter by priority"
                className="select"
                style={{ width: 'auto', minWidth: '132px', padding: '7px 10px' }}
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | TicketPriority)}
              >
                <option value="ALL">All Priorities</option>
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <button
                type="button"
                onClick={() => setHazardOnly((prev) => !prev)}
                className={`pill ${hazardOnly ? 'hazard-active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 10px' }}
              >
                <AlertTriangle size={13} />
                <span>Hazards Only</span>
              </button>

              {role === 'ORGANISATION_ADMIN' && (
                <button
                  type="button"
                  onClick={onOpenMerge}
                  className="btn btn-secondary btn-sm"
                >
                  <GitMerge size={14} />
                  <span>Merge Duplicate</span>
                </button>
              )}
            </div>
          </div>

          <div className="filter-pills">
            {STATUS_FILTER_OPTIONS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`pill ${statusFilter === st ? 'active' : ''}`}
              >
                {st === 'ALL' ? 'All Statuses' : STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </div>

        {filteredTickets.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No maintenance tickets match the current filters.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Request Details</th>
                  <th>Location</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => {
                  const techHasHazard =
                    ticket.assignedTechnician?.technicianProfile?.skills?.some(
                      (s) => s.skill === 'HAZARD'
                    ) ?? false;

                  return (
                    <tr
                      key={ticket.id}
                      className="clickable"
                      onClick={() => onSelectTicket(ticket)}
                    >
                      <td className="tabular-nums" style={{ fontWeight: 600, color: 'var(--accent)', whiteSpace: 'nowrap' }}>
                        {ticket.ticketNumber}
                      </td>

                      <td style={{ minWidth: '240px', maxWidth: '380px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {ticket.title}
                          </span>
                          {ticket.isHazard && (
                            <span className="badge badge-hazard">
                              <AlertTriangle size={11} />
                              HAZARD
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: 'var(--text-muted)',
                            marginTop: '3px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <span>{ticket.category}</span>
                          {typeof ticket._count?.comments === 'number' && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <MessageSquare size={12} />
                              <span className="tabular-nums">{ticket._count.comments}</span>
                            </span>
                          )}
                          {typeof ticket._count?.attachments === 'number' && ticket._count.attachments > 0 && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <Paperclip size={12} />
                              <span className="tabular-nums">{ticket._count.attachments}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                          {ticket.property.name}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {ticket.unit.unitNumber}
                        </div>
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span
                          className="priority-text"
                          style={{ color: PRIORITY_COLORS[ticket.priority] }}
                        >
                          <span
                            className="priority-dot"
                            style={{ backgroundColor: PRIORITY_COLORS[ticket.priority] }}
                          />
                          {ticket.priority}
                        </span>
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className={STATUS_BADGE_CLASS[ticket.status]}>
                          {STATUS_LABELS[ticket.status]}
                        </span>
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>
                        {ticket.assignedTechnician ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 500 }}>{ticket.assignedTechnician.name}</span>
                            {techHasHazard && (
                              <span className="badge badge-neutral" style={{ fontSize: '10px' }}>
                                HAZARD
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                        )}
                      </td>

                      <td
                        style={{ textAlign: 'right', whiteSpace: 'nowrap' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div style={{ display: 'inline-flex', gap: '6px', justifyContent: 'flex-end' }}>
                          {role === 'ORGANISATION_ADMIN' && ticket.status === 'NEW' && (
                            <button
                              type="button"
                              className="btn btn-warning btn-sm"
                              onClick={() => onOpenTriage(ticket)}
                            >
                              Triage
                            </button>
                          )}

                          {role === 'ORGANISATION_ADMIN' && ticket.status === 'TRIAGED' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onOpenAssign(ticket, false)}
                            >
                              Assign
                            </button>
                          )}

                          {role === 'ORGANISATION_ADMIN' && ticket.status === 'ASSIGNED' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onOpenAssign(ticket, true)}
                            >
                              Reassign
                            </button>
                          )}

                          {role === 'TECHNICIAN' && ticket.status === 'ASSIGNED' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onStatusChange(ticket.id, 'IN_PROGRESS')}
                            >
                              Start Work
                            </button>
                          )}

                          {role === 'TECHNICIAN' && ticket.status === 'IN_PROGRESS' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-warning btn-sm"
                                onClick={() =>
                                  onStatusChange(ticket.id, 'ON_HOLD', 'Awaiting parts or access')
                                }
                              >
                                Hold
                              </button>
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                onClick={() => onOpenResolve(ticket)}
                              >
                                Resolve
                              </button>
                            </>
                          )}

                          {role === 'TECHNICIAN' && ticket.status === 'ON_HOLD' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                onStatusChange(ticket.id, 'IN_PROGRESS', 'Work resumed')
                              }
                            >
                              Resume
                            </button>
                          )}

                          {role === 'RESIDENT' && ticket.status === 'RESOLVED' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                onClick={() =>
                                  onStatusChange(ticket.id, 'CLOSED', 'Resident confirmed resolution')
                                }
                              >
                                Approve &amp; Close
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  onStatusChange(ticket.id, 'IN_PROGRESS', 'Resident requested reopen')
                                }
                              >
                                Reopen
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onSelectTicket(ticket)}
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
