import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { InboundEmailResult, Ticket } from '../../types';
import { api } from '../../services/api.service';

interface InboundEmailPanelProps {
  tickets: Ticket[];
  onProcessed: () => Promise<void>;
  onNotify: (variant: 'error' | 'success' | 'info', title: string, message?: string) => void;
}

export const InboundEmailPanel: React.FC<InboundEmailPanelProps> = ({
  tickets,
  onProcessed,
  onNotify,
}) => {
  const [from, setFrom] = useState('resident@greenfield.com');
  const [subject, setSubject] = useState('Electrical hazard in corridor lighting');
  const [text, setText] = useState('Exposed wire sparking near the Apt 4B corridor stairwell.');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<InboundEmailResult | null>(null);

  const applyTemplate = (mode: 'new' | 'reply') => {
    if (mode === 'new') {
      setFrom('resident@greenfield.com');
      setSubject('Damp patch behind radiator in Apt 4B');
      setText('Noticeable damp and water marks spreading behind the living room radiator.');
      return;
    }

    const latestTicket = tickets[0]?.ticketNumber || 'TICK-10001';
    setFrom('resident@greenfield.com');
    setSubject(`Re: [${latestTicket}] Access instructions for technician`);
    setText('Spare key is available with the building concierge after 2:00 PM.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await api.simulateInboundEmail({ from, subject, text });
      setLastResult(result);
      await onProcessed();
      onNotify(
        'success',
        result.action === 'CREATED_TICKET'
          ? `Inbound email created ${result.ticketNumber}`
          : `Inbound reply appended to ${result.ticketNumber}`
      );
    } catch (err) {
      onNotify(
        'error',
        'Inbound email failed',
        err instanceof Error ? err.message : 'Unable to process payload'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px', alignItems: 'start' }}>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Inbound Email Webhook Console</h3>
            <p className="panel-subtitle">
              Exercises <code>POST /api/v1/webhooks/inbound-email</code> for new ticket creation or reply-token threading
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '18px 20px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyTemplate('new')}>
              Load New Hazard Email
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyTemplate('reply')}>
              Load Ticket Reply Thread
            </button>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="inbound-from">Sender Email (From)</label>
            <input
              id="inbound-from"
              type="email"
              required
              className="input"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="inbound-subject">Subject</label>
            <input
              id="inbound-subject"
              type="text"
              required
              className="input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="inbound-body">Email Body</label>
            <textarea
              id="inbound-body"
              rows={4}
              required
              className="textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary">
            <Send size={14} />
            <span>{submitting ? 'Processing Webhook...' : 'Send Inbound Payload'}</span>
          </button>
        </form>
      </div>

      <div className="panel" style={{ padding: '18px 20px' }}>
        <h3 className="panel-title" style={{ marginBottom: '10px' }}>Webhook Processing Result</h3>
        {!lastResult ? (
          <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Submit an inbound email payload to inspect whether the parser created a new ticket or threaded a reply onto an existing ticket.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Action</span>
              <span className="badge badge-resolved">{lastResult.action}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Ticket Number</span>
              <strong className="tabular-nums" style={{ color: 'var(--accent)' }}>{lastResult.ticketNumber}</strong>
            </div>
            {lastResult.priority && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Evaluated Priority</span>
                <strong>{lastResult.priority}</strong>
              </div>
            )}
            {lastResult.status && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                <span style={{ color: 'var(--text-muted)' }}>Status</span>
                <strong>{lastResult.status}</strong>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
