import React from 'react';
import { AnalyticsSummary } from '../../types';

interface AnalyticsPanelProps {
  analytics: AnalyticsSummary | null;
}

const renderBars = (entries: [string, number][], maxValue: number, barColor = 'var(--accent)') => {
  if (entries.length === 0) {
    return <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No data available.</div>;
  }

  return entries.map(([label, value]) => {
    const pct = maxValue > 0 ? Math.max(4, Math.round((value / maxValue) * 100)) : 0;
    return (
      <div key={label} className="bar-row">
        <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {label.replace(/_/g, ' ')}
        </span>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${pct}%`, backgroundColor: barColor }} />
        </div>
        <span className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600 }}>
          {value}
        </span>
      </div>
    );
  });
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ analytics }) => {
  if (!analytics) {
    return (
      <div className="panel" style={{ padding: '28px', color: 'var(--text-muted)' }}>
        Loading operations analytics...
      </div>
    );
  }

  const statusEntries = Object.entries(analytics.byStatus || {});
  const priorityEntries = Object.entries(analytics.byPriority || {});
  const categoryEntries = Object.entries(analytics.byCategory || {});
  const maxTechLoad = Math.max(1, ...(analytics.technicianWorkload || []).map((t) => t.activeTickets));

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Tickets</div>
          <div className="kpi-value tabular-nums">{analytics.totalTickets}</div>
          <div className="kpi-meta">Organisation total</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active / Open</div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--accent)' }}>
            {analytics.openCount}
          </div>
          <div className="kpi-meta">In triage, assigned, or active</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Resolved</div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--success)' }}>
            {analytics.resolvedCount}
          </div>
          <div className="kpi-meta">Awaiting resident confirmation</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Closed</div>
          <div className="kpi-value tabular-nums">{analytics.closedCount}</div>
          <div className="kpi-meta">Confirmed complete</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div className="panel" style={{ padding: '18px 20px' }}>
          <h3 className="panel-title" style={{ marginBottom: '14px' }}>Tickets by Status</h3>
          {renderBars(statusEntries, Math.max(1, analytics.totalTickets), 'var(--accent)')}
        </div>

        <div className="panel" style={{ padding: '18px 20px' }}>
          <h3 className="panel-title" style={{ marginBottom: '14px' }}>Tickets by Priority</h3>
          {renderBars(priorityEntries, Math.max(1, analytics.totalTickets), '#d97706')}
        </div>

        <div className="panel" style={{ padding: '18px 20px' }}>
          <h3 className="panel-title" style={{ marginBottom: '14px' }}>Tickets by Category</h3>
          {renderBars(categoryEntries, Math.max(1, analytics.totalTickets), '#0d9488')}
        </div>

        <div className="panel" style={{ padding: '18px 20px' }}>
          <h3 className="panel-title" style={{ marginBottom: '14px' }}>Technician Active Workload</h3>
          {renderBars(
            (analytics.technicianWorkload || []).map((t) => [t.name, t.activeTickets]),
            maxTechLoad,
            '#6d28d9'
          )}
        </div>
      </div>
    </div>
  );
};
