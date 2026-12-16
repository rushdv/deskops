import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Paperclip,
  Send,
  Upload,
  X,
} from 'lucide-react';
import {
  AttachmentRecord,
  CommentVisibility,
  RoleName,
  Ticket,
  TicketComment,
  TicketStatus,
} from '../../types';
import {
  PRIORITY_COLORS,
  STATUS_BADGE_CLASS,
  STATUS_LABELS,
  formatEventLabel,
  summarizeEventMetadata,
} from '../../lib/format';

interface TicketDetailDrawerProps {
  ticket: Ticket | null;
  role: RoleName;
  comments: TicketComment[];
  attachments: AttachmentRecord[];
  commentsLoading: boolean;
  uploadingAttachment: boolean;
  onClose: () => void;
  onAddComment: (ticketId: string, content: string, visibility: CommentVisibility) => Promise<void>;
  onUploadAttachment: (ticketId: string, file: File) => Promise<void>;
  onOpenTriage: (ticket: Ticket) => void;
  onOpenAssign: (ticket: Ticket, isReassign?: boolean) => void;
  onOpenResolve: (ticket: Ticket) => void;
  onStatusChange: (ticketId: string, status: TicketStatus, notes?: string) => void;
}

const LIFECYCLE_STEPS: TicketStatus[] = [
  'NEW',
  'TRIAGED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

export const TicketDetailDrawer: React.FC<TicketDetailDrawerProps> = ({
  ticket,
  role,
  comments,
  attachments,
  commentsLoading,
  uploadingAttachment,
  onClose,
  onAddComment,
  onUploadAttachment,
  onOpenTriage,
  onOpenAssign,
  onOpenResolve,
  onStatusChange,
}) => {
  const [activeTab, setActiveTab] = useState<'timeline' | 'comments' | 'attachments'>('timeline');
  const [commentText, setCommentText] = useState('');
  const [visibility, setVisibility] = useState<CommentVisibility>('PUBLIC');

  useEffect(() => {
    if (!ticket) return;
    setActiveTab('timeline');
    setCommentText('');
    setVisibility('PUBLIC');

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ticket?.id, onClose]);

  if (!ticket) return null;

  const normalizedStepStatus: TicketStatus =
    ticket.status === 'ON_HOLD' ? 'IN_PROGRESS' : ticket.status;
  const currentStepIndex = LIFECYCLE_STEPS.indexOf(normalizedStepStatus);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    await onAddComment(ticket.id, commentText.trim(), role === 'RESIDENT' ? 'PUBLIC' : visibility);
    setCommentText('');
  };

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Ticket ${ticket.ticketNumber}`}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                {ticket.ticketNumber}
              </span>
              <span className={STATUS_BADGE_CLASS[ticket.status]}>
                <span className="badge-dot" />
                {STATUS_LABELS[ticket.status]}
              </span>
              <span className="priority-text" style={{ color: PRIORITY_COLORS[ticket.priority] }}>
                <span className="priority-dot" style={{ backgroundColor: PRIORITY_COLORS[ticket.priority] }} />
                {ticket.priority}
              </span>
              {ticket.isHazard && (
                <span className="badge badge-hazard">
                  <AlertTriangle size={11} />
                  HAZARD
                </span>
              )}
            </div>
            <h3 style={{ margin: '8px 0 4px', fontSize: '16px', fontWeight: 600 }}>
              {ticket.title}
            </h3>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {ticket.property.name} &middot; {ticket.unit.unitNumber} &middot; {ticket.category}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary btn-icon"
            aria-label="Close ticket drawer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          {/* Visual Lifecycle Stepper */}
          <div className="stepper" aria-label="Ticket Lifecycle">
            {LIFECYCLE_STEPS.map((step, index) => {
              const isDone = index < currentStepIndex;
              const isCurrent = index === currentStepIndex;
              const barClass =
                isCurrent && ticket.status === 'ON_HOLD'
                  ? 'step-bar hold'
                  : isDone
                    ? 'step-bar done'
                    : isCurrent
                      ? 'step-bar current'
                      : 'step-bar';

              return (
                <div key={step} className="step-item">
                  <div className={barClass} />
                  <span className={`step-label ${isCurrent ? 'active' : ''}`}>
                    {isCurrent && ticket.status === 'ON_HOLD' ? 'On Hold' : STATUS_LABELS[step]}
                  </span>
                </div>
              );
            })}
          </div>

          {ticket.isHazard && (
            <div className="callout callout-danger" style={{ marginBottom: '14px' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Harrowfield Safety Rule:</strong> Damp, gas, or electrical hazard ticket. Auto-escalated to <strong>URGENT</strong> and requires a technician with the <strong>HAZARD</strong> certification before transitioning to In Progress.
              </div>
            </div>
          )}

          {/* Description & Metadata */}
          <div
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderRadius: '8px',
              padding: '12px 14px',
              marginBottom: '14px',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '13px', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
              {ticket.description}
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '14px',
                marginTop: '10px',
                paddingTop: '10px',
                borderTop: '1px solid var(--border-subtle)',
                fontSize: '12px',
                color: 'var(--text-muted)',
              }}
            >
              <span>
                Requester: <strong style={{ color: 'var(--text-secondary)' }}>{ticket.createdBy.name}</strong>
              </span>
              <span>
                Assignee:{' '}
                <strong style={{ color: 'var(--text-secondary)' }}>
                  {ticket.assignedTechnician ? ticket.assignedTechnician.name : 'Unassigned'}
                </strong>
              </span>
              <span className="tabular-nums">
                Opened: {new Date(ticket.createdAt).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Contextual Workflow Actions */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
            {role === 'ORGANISATION_ADMIN' && ticket.status === 'NEW' && (
              <button type="button" className="btn btn-warning btn-sm" onClick={() => onOpenTriage(ticket)}>
                Triage Ticket
              </button>
            )}
            {role === 'ORGANISATION_ADMIN' && ticket.status === 'TRIAGED' && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenAssign(ticket, false)}>
                Assign Technician
              </button>
            )}
            {role === 'ORGANISATION_ADMIN' && ticket.status === 'ASSIGNED' && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpenAssign(ticket, true)}>
                Reassign Technician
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
                  onClick={() => onStatusChange(ticket.id, 'ON_HOLD', 'Awaiting parts or access')}
                >
                  Put On Hold
                </button>
                <button type="button" className="btn btn-success btn-sm" onClick={() => onOpenResolve(ticket)}>
                  Mark Resolved
                </button>
              </>
            )}
            {role === 'TECHNICIAN' && ticket.status === 'ON_HOLD' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onStatusChange(ticket.id, 'IN_PROGRESS', 'Work resumed')}
              >
                Resume Work
              </button>
            )}
            {role === 'RESIDENT' && ticket.status === 'RESOLVED' && (
              <>
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => onStatusChange(ticket.id, 'CLOSED', 'Resident confirmed resolution')}
                >
                  Approve &amp; Close
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onStatusChange(ticket.id, 'IN_PROGRESS', 'Resident requested reopen')}
                >
                  Reopen Ticket
                </button>
              </>
            )}
          </div>

          {/* Drawer Tabs */}
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`}
              onClick={() => setActiveTab('timeline')}
            >
              Timeline ({ticket.events?.length || 0})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'comments' ? 'active' : ''}`}
              onClick={() => setActiveTab('comments')}
            >
              Comments ({comments.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'attachments' ? 'active' : ''}`}
              onClick={() => setActiveTab('attachments')}
            >
              Attachments ({attachments.length})
            </button>
          </div>

          {/* Tab 1: Audit Timeline */}
          {activeTab === 'timeline' && (
            <div>
              {(!ticket.events || ticket.events.length === 0) ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No audit events recorded.</div>
              ) : (
                ticket.events.map((ev, idx) => {
                  const notes = summarizeEventMetadata(ev.metadata);
                  return (
                    <div
                      key={ev.id}
                      style={{
                        position: 'relative',
                        paddingLeft: '18px',
                        paddingBottom: '16px',
                        borderLeft:
                          idx === (ticket.events?.length || 0) - 1
                            ? '2px solid transparent'
                            : '2px solid var(--border-subtle)',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          left: '-5px',
                          top: '4px',
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--accent)',
                        }}
                      />
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }} className="tabular-nums">
                        {new Date(ev.createdAt).toLocaleString()} &middot;{' '}
                        <strong style={{ color: 'var(--text-secondary)' }}>{ev.actor.name}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          {formatEventLabel(ev.eventType)}
                        </span>
                        {ev.toStatus && (
                          <span className="badge badge-neutral">
                            {ev.fromStatus ? `${STATUS_LABELS[ev.fromStatus]} -> ` : ''}
                            {STATUS_LABELS[ev.toStatus]}
                          </span>
                        )}
                      </div>
                      {notes.length > 0 && (
                        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                          {notes.join(' · ')}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Tab 2: Comments */}
          {activeTab === 'comments' && (
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                {commentsLoading && comments.length === 0 ? (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Loading comments...</div>
                ) : comments.length === 0 ? (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No comments recorded on this ticket.</div>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: c.visibility === 'INTERNAL' ? 'var(--warning-bg)' : 'var(--bg-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }} className="tabular-nums">
                          <strong style={{ color: 'var(--text-primary)' }}>{c.author.name}</strong> &middot;{' '}
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                        <span
                          className={`badge ${c.visibility === 'INTERNAL' ? 'badge-triaged' : 'badge-new'}`}
                        >
                          {c.visibility}
                        </span>
                      </div>
                      <div style={{ marginTop: '5px', fontSize: '13px', whiteSpace: 'pre-wrap' }}>{c.content}</div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSubmitComment}>
                {role !== 'RESIDENT' && (
                  <div className="field-group">
                    <label className="field-label" htmlFor="comment-visibility">Visibility</label>
                    <select
                      id="comment-visibility"
                      className="select"
                      value={visibility}
                      onChange={(e) => setVisibility(e.target.value as CommentVisibility)}
                    >
                      <option value="PUBLIC">PUBLIC (Visible to Resident and Staff)</option>
                      <option value="INTERNAL">INTERNAL (Staff Only)</option>
                    </select>
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label" htmlFor="comment-content">Add Note</label>
                  <textarea
                    id="comment-content"
                    rows={3}
                    required
                    className="textarea"
                    placeholder="Write an update or field note..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                </div>

                <button type="submit" disabled={commentsLoading} className="btn btn-primary btn-sm">
                  <Send size={13} />
                  <span>{commentsLoading ? 'Posting...' : 'Post Comment'}</span>
                </button>
              </form>
            </div>
          )}

          {/* Tab 3: Attachments */}
          {activeTab === 'attachments' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Accepted formats: Images or PDF
                </span>
                <label className="btn btn-secondary btn-sm" style={{ cursor: uploadingAttachment ? 'not-allowed' : 'pointer' }}>
                  <Upload size={14} />
                  <span>{uploadingAttachment ? 'Uploading...' : 'Upload File'}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    disabled={uploadingAttachment}
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void onUploadAttachment(ticket.id, file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {attachments.length === 0 ? (
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No attachments uploaded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '6px',
                        backgroundColor: 'var(--bg-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        {att.mimeType.includes('pdf') ? <FileText size={15} /> : <Paperclip size={15} />}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {att.fileName}
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }} className="tabular-nums">
                            {Math.max(1, Math.round(att.fileSize / 1024))} KB
                          </div>
                        </div>
                      </div>
                      <span className="badge badge-neutral">{att.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
