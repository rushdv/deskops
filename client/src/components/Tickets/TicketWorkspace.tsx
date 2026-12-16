import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  GitMerge,
  LayoutGrid,
  MessageSquare,
  Paperclip,
  Search,
  ShieldCheck,
  Table2,
} from 'lucide-react';
import { Property, RoleName, Ticket, TicketPriority, TicketStatus, UserSession } from '../../types';
import {
  PRIORITY_COLORS,
  STATUS_BADGE_CLASS,
  STATUS_LABELS,
  exportToCsv,
  formatRelativeTime,
} from '../../lib/format';

interface TicketWorkspaceProps {
  tickets: Ticket[];
  properties: Property[];
  user: UserSession;
  loading?: boolean;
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

const PRIORITY_RANK: Record<TicketPriority, number> = {
  URGENT: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

type ViewMode = 'table' | 'board';
type SortMode = 'newest' | 'oldest' | 'priority';

export const TicketWorkspace: React.FC<TicketWorkspaceProps> = ({
  tickets,
  properties,
  user,
  loading = false,
  onSelectTicket,
  onOpenTriage,
  onOpenAssign,
  onOpenResolve,
  onOpenMerge,
  onStatusChange,
}) => {
  const role: RoleName = user.role;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TicketStatus>('ALL');
  const [propertyFilter, setPropertyFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TicketPriority>('ALL');
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [hazardOnly, setHazardOnly] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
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
    const statusCounts: Record<string, number> = { ALL: tickets.length };
    let open = 0;
    let hazards = 0;
    let awaitingAction = 0;
    let resolved = 0;

    for (const t of tickets) {
      statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
      if (t.status !== 'RESOLVED' && t.status !== 'CLOSED') open += 1;
      else resolved += 1;
      if (t.isHazard) hazards += 1;

      if (role === 'ORGANISATION_ADMIN' && (t.status === 'NEW' || t.status === 'TRIAGED')) {
        awaitingAction += 1;
      } else if (role === 'TECHNICIAN' && (t.status === 'ASSIGNED' || t.status === 'IN_PROGRESS')) {
        awaitingAction += 1;
      } else if (role === 'RESIDENT' && t.status === 'RESOLVED') {
        awaitingAction += 1;
      }
    }

    const resolutionRate = tickets.length > 0 ? Math.round((resolved / tickets.length) * 100) : 0;
    return {
      total: tickets.length,
      open,
      hazards,
      awaitingAction,
      resolved,
      resolutionRate,
      statusCounts,
    };
  }, [tickets, role]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (propertyFilter !== 'ALL' && t.property.id !== propertyFilter) return false;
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

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        const diff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        if (diff !== 0) return diff;
      }
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortBy === 'oldest' ? ta - tb : tb - ta;
    });
  }, [tickets, search, statusFilter, propertyFilter, priorityFilter, hazardOnly, sortBy]);

  const handleExportCsv = () => {
    exportToCsv(
      `deskops-tickets-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Ticket Number', 'Title', 'Category', 'Priority', 'Status', 'Hazard', 'Property', 'Unit', 'Assignee', 'Created At'],
      filteredTickets.map((t) => [
        t.ticketNumber,
        t.title,
        t.category,
        t.priority,
        t.status,
        t.isHazard ? 'YES' : 'NO',
        t.property.name,
        t.unit.unitNumber,
        t.assignedTechnician?.name || 'Unassigned',
        t.createdAt,
      ])
    );
  };

  const renderPrimaryActions = (ticket: Ticket, compact = false) => {
    const btnSize = 'btn-sm';
    return (
      <div className="inline-flex items-center gap-1 justify-end flex-nowrap">
        {role === 'ORGANISATION_ADMIN' && ticket.status === 'NEW' && (
          <button
            type="button"
            className={`btn btn-warning ${btnSize}`}
            onClick={() => onOpenTriage(ticket)}
          >
            Triage
          </button>
        )}

        {role === 'ORGANISATION_ADMIN' && ticket.status === 'TRIAGED' && (
          <button
            type="button"
            className={`btn btn-primary ${btnSize}`}
            onClick={() => onOpenAssign(ticket, false)}
          >
            Assign
          </button>
        )}

        {role === 'ORGANISATION_ADMIN' && ticket.status === 'ASSIGNED' && (
          <button
            type="button"
            className={`btn btn-secondary ${btnSize}`}
            onClick={() => onOpenAssign(ticket, true)}
          >
            Reassign
          </button>
        )}

        {role === 'TECHNICIAN' && ticket.status === 'ASSIGNED' && (
          <button
            type="button"
            className={`btn btn-primary ${btnSize}`}
            onClick={() => onStatusChange(ticket.id, 'IN_PROGRESS')}
          >
            Start Work
          </button>
        )}

        {role === 'TECHNICIAN' && ticket.status === 'IN_PROGRESS' && (
          <>
            <button
              type="button"
              className={`btn btn-warning ${btnSize}`}
              onClick={() =>
                onStatusChange(ticket.id, 'ON_HOLD', 'Awaiting parts or access')
              }
            >
              Hold
            </button>
            <button
              type="button"
              className={`btn btn-success ${btnSize}`}
              onClick={() => onOpenResolve(ticket)}
            >
              Resolve
            </button>
          </>
        )}

        {role === 'TECHNICIAN' && ticket.status === 'ON_HOLD' && (
          <button
            type="button"
            className={`btn btn-primary ${btnSize}`}
            onClick={() => onStatusChange(ticket.id, 'IN_PROGRESS', 'Work resumed')}
          >
            Resume
          </button>
        )}

        {role === 'RESIDENT' && ticket.status === 'RESOLVED' && (
          <>
            <button
              type="button"
              className={`btn btn-success ${btnSize}`}
              onClick={() =>
                onStatusChange(ticket.id, 'CLOSED', 'Resident confirmed resolution')
              }
            >
              Approve &amp; Close
            </button>
            <button
              type="button"
              className={`btn btn-danger ${btnSize}`}
              onClick={() =>
                onStatusChange(ticket.id, 'IN_PROGRESS', 'Resident requested reopen')
              }
            >
              Reopen
            </button>
          </>
        )}

        {!compact && (
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            style={{ padding: '4px 6px' }}
            aria-label={`Open ${ticket.ticketNumber} details`}
            title="Open ticket details"
            onClick={() => onSelectTicket(ticket)}
          >
            <ChevronRight size={14} />
          </button>
        )}
      </div>
    );
  };

  const awaitingLabel =
    role === 'ORGANISATION_ADMIN'
      ? 'Needs Triage / Assign'
      : role === 'TECHNICIAN'
        ? 'Active Workbench'
        : 'Awaiting Confirmation';

  const boardColumns: { id: string; title: string; statuses: TicketStatus[] }[] = [
    { id: 'new', title: 'New', statuses: ['NEW'] },
    { id: 'triaged', title: 'Triaged', statuses: ['TRIAGED'] },
    { id: 'assigned', title: 'Assigned', statuses: ['ASSIGNED'] },
    { id: 'active', title: 'In Progress', statuses: ['IN_PROGRESS', 'ON_HOLD'] },
    { id: 'done', title: 'Resolved & Closed', statuses: ['RESOLVED', 'CLOSED'] },
  ];

  const isTechHazard = user.skills?.includes('HAZARD') ?? false;

  return (
    <div>
      {/* Role Context Banner */}
      {role === 'RESIDENT' && (stats.statusCounts['RESOLVED'] || 0) > 0 && (
        <div className="callout callout-info mb-4 items-center justify-between flex-wrap">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>
              <strong>{stats.statusCounts['RESOLVED']}</strong> resolved request(s) ready for your confirmation or reopen decision.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setStatusFilter('RESOLVED')}
          >
            Review Resolved
          </button>
        </div>
      )}

      {role === 'TECHNICIAN' && (
        <div className="panel mb-4 px-4 py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 text-[13px]">
            <ShieldCheck
              size={17}
              style={{ color: isTechHazard ? 'var(--success)' : 'var(--text-muted)' }}
            />
            <span>
              Clearance:{' '}
              <strong>{isTechHazard ? 'HAZARD Certified' : 'Standard Maintenance'}</strong>
              {!isTechHazard && (
                <span style={{ color: 'var(--text-muted)' }}>
                  {' '}
                  &middot; Damp, gas, and electrical hazard jobs require HAZARD certification
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(user.skills || []).map((skill) => (
              <span
                key={skill}
                className={`badge ${skill === 'HAZARD' ? 'badge-hazard' : 'badge-neutral'}`}
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <span className="kpi-label">Total Visible</span>
            <ClipboardList size={15} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="kpi-value tabular-nums">{stats.total}</div>
          <div className="kpi-meta">{stats.open} currently open</div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <span className="kpi-label">{awaitingLabel}</span>
            <Clock size={15} style={{ color: 'var(--accent)' }} />
          </div>
          <div className="kpi-value tabular-nums">{stats.awaitingAction}</div>
          <div className="kpi-meta">Pending immediate step</div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <span className="kpi-label">Safety Hazards</span>
            <AlertTriangle
              size={15}
              style={{ color: stats.hazards > 0 ? 'var(--danger)' : 'var(--text-muted)' }}
            />
          </div>
          <div
            className="kpi-value tabular-nums"
            style={{ color: stats.hazards > 0 ? 'var(--danger)' : 'var(--text-primary)' }}
          >
            {stats.hazards}
          </div>
          <div className="kpi-meta">Damp, gas, or electrical</div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center justify-between">
            <span className="kpi-label">Completion Rate</span>
            <CheckCircle2 size={15} style={{ color: 'var(--success)' }} />
          </div>
          <div className="kpi-value tabular-nums">{stats.resolutionRate}%</div>
          <div className="kpi-meta">{stats.resolved} resolved or closed</div>
        </div>
      </div>

      {/* Main Workspace Panel */}
      <div className="panel">
        <div className="toolbar">
          <div className="toolbar-row">
            <div className="search-wrap" style={{ maxWidth: '380px' }}>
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

            <div className="flex items-center gap-2 flex-wrap">
              <div
                className="inline-flex rounded-md border p-0.5"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-subtle)' }}
                role="group"
                aria-label="Workspace view mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                    viewMode === 'table' ? 'shadow-xs' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: viewMode === 'table' ? 'var(--bg-surface)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Table2 size={13} />
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('board')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                    viewMode === 'board' ? 'shadow-xs' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: viewMode === 'board' ? 'var(--bg-surface)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                >
                  <LayoutGrid size={13} />
                  <span>Board</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredTickets.length === 0}
                className="btn btn-secondary btn-sm"
                title="Export filtered tickets to CSV"
              >
                <Download size={13} />
                <span>CSV</span>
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

          <div className="toolbar-row">
            <div className="filter-pills">
              {STATUS_FILTER_OPTIONS.map((st) => {
                const count = stats.statusCounts[st] || 0;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`pill inline-flex items-center gap-1.5 ${statusFilter === st ? 'active' : ''}`}
                  >
                    <span>{st === 'ALL' ? 'All' : STATUS_LABELS[st]}</span>
                    <span className="tabular-nums opacity-70 text-[11px]">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {properties.length > 1 && (
                <select
                  aria-label="Filter by property"
                  className="select"
                  style={{ width: 'auto', minWidth: '132px', padding: '5px 8px', fontSize: '12px' }}
                  value={propertyFilter}
                  onChange={(e) => setPropertyFilter(e.target.value)}
                >
                  <option value="ALL">All Properties</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Filter by priority"
                className="select"
                style={{ width: 'auto', minWidth: '112px', padding: '5px 8px', fontSize: '12px' }}
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | TicketPriority)}
              >
                <option value="ALL">All Priorities</option>
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <select
                aria-label="Sort tickets"
                className="select"
                style={{ width: 'auto', minWidth: '118px', padding: '5px 8px', fontSize: '12px' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="priority">Highest Priority</option>
              </select>

              <button
                type="button"
                onClick={() => setHazardOnly((prev) => !prev)}
                className={`pill ${hazardOnly ? 'hazard-active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 9px' }}
              >
                <AlertTriangle size={12} />
                <span>Hazards ({stats.hazards})</span>
              </button>
            </div>
          </div>
        </div>

        {loading && tickets.length === 0 ? (
          <div className="p-5 space-y-3">
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-12 px-6 text-center" style={{ color: 'var(--text-muted)' }}>
            <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              No maintenance tickets match the current filters
            </div>
            {(search || statusFilter !== 'ALL' || propertyFilter !== 'ALL' || priorityFilter !== 'ALL' || hazardOnly) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm mt-3"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                  setPropertyFilter('ALL');
                  setPriorityFilter('ALL');
                  setHazardOnly(false);
                }}
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : viewMode === 'table' ? (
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
                      className={`clickable ${ticket.isHazard ? 'hazard-row' : ''}`}
                      onClick={() => onSelectTicket(ticket)}
                    >
                      <td style={{ whiteSpace: 'nowrap', width: '92px' }}>
                        <div className="tabular-nums font-semibold text-xs" style={{ color: 'var(--accent)' }}>
                          {ticket.ticketNumber}
                        </div>
                        <div className="tabular-nums text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {formatRelativeTime(ticket.createdAt)}
                        </div>
                      </td>

                      <td className="max-w-[230px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-[13px] leading-snug" style={{ color: 'var(--text-primary)' }}>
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
                          className="text-[11.5px] mt-0.5 flex items-center gap-2"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span>{ticket.category}</span>
                          {typeof ticket._count?.comments === 'number' && (
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare size={11} />
                              <span className="tabular-nums">{ticket._count.comments}</span>
                            </span>
                          )}
                          {typeof ticket._count?.attachments === 'number' &&
                            ticket._count.attachments > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <Paperclip size={11} />
                                <span className="tabular-nums">{ticket._count.attachments}</span>
                              </span>
                            )}
                        </div>
                      </td>

                      <td className="max-w-[130px]">
                        <div className="font-medium text-xs truncate" style={{ color: 'var(--text-primary)' }} title={ticket.property.name}>
                          {ticket.property.name}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {ticket.unit.unitNumber}
                        </div>
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span
                          className="priority-text text-[11.5px]"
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
                          <span className="badge-dot" />
                          {STATUS_LABELS[ticket.status]}
                        </span>
                      </td>

                      <td className="max-w-[130px]">
                        {ticket.assignedTechnician ? (
                          <div
                            className="flex items-center gap-1.5"
                            title={`${ticket.assignedTechnician.name}${techHasHazard ? ' (HAZARD Certified)' : ''}`}
                          >
                            <span
                              aria-hidden="true"
                              className="w-5 h-5 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--border-strong)',
                              }}
                            >
                              {ticket.assignedTechnician.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </span>
                            <span className="font-medium text-xs truncate">
                              {ticket.assignedTechnician.name}
                            </span>
                            {techHasHazard && (
                              <ShieldCheck
                                size={13}
                                style={{ color: 'var(--danger)', flexShrink: 0 }}
                                aria-label="HAZARD certified"
                              />
                            )}
                          </div>
                        ) : (
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                        )}
                      </td>

                      <td
                        style={{ textAlign: 'right', whiteSpace: 'nowrap' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {renderPrimaryActions(ticket, false)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Board (Kanban) View */
          <div className="p-3.5 overflow-x-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {boardColumns.map((col) => {
                const colTickets = filteredTickets.filter((t) =>
                  col.statuses.includes(t.status)
                );
                return (
                  <div
                    key={col.id}
                    className="rounded-lg border p-2.5 flex flex-col gap-2.5"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-subtle)',
                      minHeight: '340px',
                    }}
                  >
                    <div className="flex items-center justify-between px-1 py-0.5">
                      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        {col.title}
                      </span>
                      <span className="badge badge-neutral tabular-nums">{colTickets.length}</span>
                    </div>

                    {colTickets.length === 0 ? (
                      <div
                        className="rounded-md border border-dashed py-8 text-center text-xs"
                        style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}
                      >
                        Empty
                      </div>
                    ) : (
                      colTickets.map((ticket) => (
                        <div
                          key={ticket.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectTicket(ticket)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectTicket(ticket);
                            }
                          }}
                          className="rounded-lg border p-2.5 text-left cursor-pointer transition-colors"
                          style={{
                            borderColor: ticket.isHazard ? 'var(--danger-border)' : 'var(--border-subtle)',
                            backgroundColor: 'var(--bg-surface)',
                            boxShadow: 'var(--shadow-sm)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1 flex-wrap">
                            <span className="tabular-nums text-[10.5px] font-semibold whitespace-nowrap" style={{ color: 'var(--accent)' }}>
                              {ticket.ticketNumber}
                            </span>
                            <span className="priority-text text-[10px] whitespace-nowrap" style={{ color: PRIORITY_COLORS[ticket.priority] }}>
                              <span
                                className="priority-dot"
                                style={{ backgroundColor: PRIORITY_COLORS[ticket.priority] }}
                              />
                              {ticket.priority}
                            </span>
                          </div>

                          <div className="mt-1.5 text-[13px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                            {ticket.title}
                          </div>

                          <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                            {ticket.isHazard && (
                              <span className="badge badge-hazard text-[10px]">HAZARD</span>
                            )}
                            {ticket.status === 'ON_HOLD' && (
                              <span className="badge badge-on-hold text-[10px]">On Hold</span>
                            )}
                            <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                              {ticket.unit.unitNumber} &middot; {ticket.category}
                            </span>
                          </div>

                          <div
                            className="mt-2.5 pt-2 border-t flex items-center justify-between gap-2"
                            style={{ borderColor: 'var(--border-subtle)' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                              {ticket.assignedTechnician?.name || formatRelativeTime(ticket.createdAt)}
                            </span>
                            {renderPrimaryActions(ticket, true)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
