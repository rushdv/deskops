import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AuditLogEntry } from '../../types';
import { STATUS_LABELS, formatEventLabel, summarizeEventMetadata } from '../../lib/format';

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

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h3 className="panel-title">Immutable Audit Trail</h3>
          <p className="panel-subtitle">
            Tenant-scoped record of ticket creation, triage, assignments, status changes, and merges
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
            style={{ width: 'auto', minWidth: '160px' }}
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
          >
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {type === 'ALL' ? 'All Event Types' : formatEventLabel(type)}
              </option>
            ))}
          </select>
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
                <th>Timestamp</th>
                <th>Ticket</th>
                <th>Event</th>
                <th>Transition / Detail</th>
                <th>Actor</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ev) => {
                const summary = summarizeEventMetadata(ev.metadata);
                return (
                  <tr key={ev.id}>
                    <td className="tabular-nums" style={{ fontSize: '12.5px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(ev.createdAt).toLocaleString()}
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 600, color: 'var(--accent)', whiteSpace: 'nowrap' }}>
                      {ev.ticket?.ticketNumber || '—'}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="badge badge-neutral">{formatEventLabel(ev.eventType)}</span>
                    </td>
                    <td style={{ fontSize: '13px' }}>
                      {ev.toStatus && (
                        <span style={{ fontWeight: 500, marginRight: '8px' }}>
                          {ev.fromStatus ? `${STATUS_LABELS[ev.fromStatus]} -> ` : ''}
                          {STATUS_LABELS[ev.toStatus]}
                        </span>
                      )}
                      {summary.length > 0 && (
                        <span style={{ color: 'var(--text-muted)' }}>{summary.join(' · ')}</span>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 500 }}>{ev.actor.name}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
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
