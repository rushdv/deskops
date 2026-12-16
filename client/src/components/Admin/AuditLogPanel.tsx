import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { AuditLogEntry } from '../../types';
import {
  STATUS_LABELS,
  exportToCsv,
  formatEventLabel,
  formatRelativeTime,
  summarizeEventMetadata,
} from '../../lib/format';

interface AuditLogPanelProps {
  logs: AuditLogEntry[];
}

export const AuditLogPanel: React.FC<AuditLogPanelProps> = ({ logs }) => {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('ALL');

  const eventTypes = useMemo(
    () => ['ALL', ...Array.from(new Set(logs.map((l) => l.eventType)))],
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((ev) => {
      if (eventFilter !== 'ALL' && ev.eventType !== eventFilter) return false;
      if (!q) return true;
      return (
        (ev.ticket?.ticketNumber || '').toLowerCase().includes(q) ||
        (ev.ticket?.title || '').toLowerCase().includes(q) ||
        ev.actor.name.toLowerCase().includes(q) ||
        ev.eventType.toLowerCase().includes(q)
      );
    });
  }, [logs, search, eventFilter]);

  const handleExportCsv = () => {
    exportToCsv(
      `deskops-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Timestamp', 'Ticket Number', 'Event Type', 'From Status', 'To Status', 'Actor', 'Detail'],
      filtered.map((ev) => [
        ev.createdAt,
        ev.ticket?.ticketNumber || '',
        ev.eventType,
        ev.fromStatus || '',
        ev.toStatus || '',
        ev.actor.name,
        summarizeEventMetadata(ev.metadata).join('; '),
      ])
    );
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h3 className="panel-title">Immutable Audit Trail</h3>
          <p className="panel-subtitle">
            Tenant-scoped log of ticket creation, triage, assignments, transitions, and merges
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="search-wrap" style={{ minWidth: '210px' }}>
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input search-input"
              placeholder="Filter by ticket or actor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by event type"
            className="select"
            style={{ width: 'auto', minWidth: '155px' }}
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
          >
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {type === 'ALL' ? 'All Event Types' : formatEventLabel(type)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="btn btn-secondary btn-sm"
          >
            <Download size={13} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No audit events match the selected filter.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Ticket</th>
                <th>Event</th>
                <th>Transition &amp; Context</th>
                <th>Actor</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ev) => {
                const summary = summarizeEventMetadata(ev.metadata);
                return (
                  <tr key={ev.id}>
                    <td className="tabular-nums whitespace-nowrap">
                      <div className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                        {formatRelativeTime(ev.createdAt)}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {new Date(ev.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="tabular-nums font-semibold whitespace-nowrap" style={{ color: 'var(--accent)' }}>
                      {ev.ticket?.ticketNumber || '—'}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="badge badge-neutral">{formatEventLabel(ev.eventType)}</span>
                    </td>
                    <td className="text-[13px]">
                      {ev.toStatus && (
                        <span className="font-medium mr-2">
                          {ev.fromStatus ? `${STATUS_LABELS[ev.fromStatus]} -> ` : ''}
                          {STATUS_LABELS[ev.toStatus]}
                        </span>
                      )}
                      {summary.length > 0 && (
                        <span style={{ color: 'var(--text-muted)' }}>{summary.join(' · ')}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="font-medium">{ev.actor.name}</div>
                      <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                        {ev.actor.role?.name || ev.actor.email}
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
  );
};
