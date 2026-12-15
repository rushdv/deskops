import React from 'react';
import { RotateCcw } from 'lucide-react';
import { DeadLetterState, QueueCounts } from '../../types';

interface QueueMonitorPanelProps {
  dlqState: DeadLetterState;
  onReplay: (queueName: string, jobId: string) => Promise<void>;
}

const QueueCard: React.FC<{ title: string; counts?: QueueCounts }> = ({ title, counts }) => {
  const c = counts || { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 };
  return (
    <div className="panel" style={{ padding: '16px 18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={{ fontWeight: 600, fontSize: '14px' }}>{title}</span>
        <span className="badge badge-neutral">BullMQ</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '8px', textAlign: 'center' }}>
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
              borderRadius: '6px',
              padding: '8px 4px',
            }}
          >
            <div className="tabular-nums" style={{ fontSize: '16px', fontWeight: 700 }}>{val}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const QueueMonitorPanel: React.FC<QueueMonitorPanelProps> = ({ dlqState, onReplay }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 className="panel-title">Redis &amp; Worker Telemetry</h3>
          <p className="panel-subtitle">
            Jobs use 3 retry attempts with exponential backoff and idempotent worker checks before entering the Dead-Letter Queue.
          </p>
        </div>
        <span className={`badge ${dlqState.redisAvailable ? 'badge-resolved' : 'badge-closed'}`}>
          {dlqState.redisAvailable ? 'Redis Broker Connected' : 'Redis Broker Offline'}
        </span>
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
