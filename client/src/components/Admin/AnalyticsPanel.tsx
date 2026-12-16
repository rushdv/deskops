import React from 'react';
import { AnalyticsSummary } from '../../types';

interface AnalyticsPanelProps {
  analytics: AnalyticsSummary | null;
}

const renderBars = (
  entries: [string, number][],
  totalBase: number,
  barColor = 'var(--accent)'
) => {
  if (entries.length === 0) {
    return <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No data available.</div>;
  }

  return entries.map(([label, value]) => {
    const pct = totalBase > 0 ? Math.round((value / totalBase) * 100) : 0;
    const widthPct = value > 0 ? Math.max(4, pct) : 0;
    return (
      <div
        key={label}
        style={{
          display: 'grid',
          gridTemplateColumns: '126px 1fr 70px',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '10px',
          fontSize: '12.5px',
        }}
      >
        <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {label.replace(/_/g, ' ')}
        </span>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${widthPct}%`, backgroundColor: barColor }} />
        </div>
        <span className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600 }}>
          {value} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({pct}%)</span>
        </span>
      </div>
    );
  });
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ analytics }) => {
  if (!analytics) {
    return (
      <div className="panel p-6 space-y-3">
        <div className="skeleton h-6 w-48" />
        <div className="skeleton h-28 w-full" />
      </div>
    );
  }

  const statusEntries = Object.entries(analytics.byStatus || {});
  const priorityEntries = Object.entries(analytics.byPriority || {});
  const categoryEntries = Object.entries(analytics.byCategory || {});
  const maxTechLoad = Math.max(1, ...(analytics.technicianWorkload || []).map((t) => t.activeTickets));
  const completedCount = (analytics.resolvedCount || 0) + (analytics.closedCount || 0);
  const completionRate =
    analytics.totalTickets > 0
      ? Math.round((completedCount / analytics.totalTickets) * 100)
      : 0;
  const urgentCount = analytics.byPriority?.URGENT || 0;

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Tickets</div>
          <div className="kpi-value tabular-nums">{analytics.totalTickets}</div>
          <div className="kpi-meta">{analytics.openCount} currently open</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Completion Rate</div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--success)' }}>
            {completionRate}%
          </div>
          <div className="kpi-meta">{completedCount} resolved or closed</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Urgent Escalations</div>
          <div
            className="kpi-value tabular-nums"
            style={{ color: urgentCount > 0 ? 'var(--danger)' : 'var(--text-primary)' }}
          >
            {urgentCount}
          </div>
          <div className="kpi-meta">Priority URGENT tickets</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Closed Confirmed</div>
          <div className="kpi-value tabular-nums">{analytics.closedCount}</div>
          <div className="kpi-meta">{analytics.resolvedCount} pending confirmation</div>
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
