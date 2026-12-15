import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { Property, TechnicianSummary, Ticket, TicketPriority } from '../../types';
import { detectHazardText } from '../../lib/format';

const useEscapeClose = (isOpen: boolean, onClose: () => void) => {
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);
};

interface CreateTicketModalProps {
  open: boolean;
  properties: Property[];
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    propertyId: string;
    unitId: string;
    category: string;
    priority: TicketPriority;
    title: string;
    description: string;
  }) => Promise<void>;
}

export const CreateTicketModal: React.FC<CreateTicketModalProps> = ({
  open,
  properties,
  loading,
  onClose,
  onSubmit,
}) => {
  const [propertyId, setPropertyId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [category, setCategory] = useState('Plumbing');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEscapeClose(open, onClose);

  useEffect(() => {
    if (open && properties.length > 0) {
      setPropertyId((prev) => prev || properties[0].id);
      setUnitId((prev) => prev || properties[0].units[0]?.id || '');
    }
  }, [open, properties]);

  if (!open) return null;

  const matchedHazard = detectHazardText(title, description, category);
  const selectedProperty = properties.find((p) => p.id === propertyId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({ propertyId, unitId, category, priority, title, description });
    setTitle('');
    setDescription('');
    setPriority('MEDIUM');
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="New Maintenance Request">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Submit Maintenance Request</h3>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-icon" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="field-group">
                <label className="field-label" htmlFor="create-property">Property</label>
                <select
                  id="create-property"
                  className="select"
                  value={propertyId}
                  onChange={(e) => {
                    const prop = properties.find((p) => p.id === e.target.value);
                    setPropertyId(e.target.value);
                    setUnitId(prop?.units[0]?.id || '');
                  }}
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="create-unit">Unit</label>
                <select
                  id="create-unit"
                  className="select"
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                >
                  {selectedProperty?.units.map((u) => (
                    <option key={u.id} value={u.id}>{u.unitNumber}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="field-group">
                <label className="field-label" htmlFor="create-category">Category</label>
                <select
                  id="create-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Plumbing">Plumbing</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Gas">Gas</option>
                  <option value="Damp & Mould">Damp &amp; Mould</option>
                  <option value="HVAC">HVAC</option>
                  <option value="Carpentry">Carpentry</option>
                  <option value="General">General Maintenance</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="create-priority">Requested Priority</label>
                <select
                  id="create-priority"
                  className="select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="create-title">Request Title</label>
              <input
                id="create-title"
                type="text"
                required
                minLength={3}
                className="input"
                placeholder="e.g. Water leak under kitchen sink"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="create-description">Description</label>
              <textarea
                id="create-description"
                rows={3}
                required
                minLength={3}
                className="textarea"
                placeholder="Describe the location, symptoms, and access details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {matchedHazard && (
              <div className="callout callout-danger">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  Safety hazard detected (&ldquo;{matchedHazard}&rdquo;). Priority will be escalated to <strong>URGENT</strong> and assignment will require a <strong>HAZARD</strong>-certified technician.
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface TriageModalProps {
  ticket: Ticket | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (ticketId: string, category: string, priority: TicketPriority) => Promise<void>;
}

export const TriageModal: React.FC<TriageModalProps> = ({ ticket, loading, onClose, onSubmit }) => {
  const [category, setCategory] = useState('Plumbing');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');

  useEscapeClose(Boolean(ticket), onClose);

  useEffect(() => {
    if (ticket) {
      setCategory(ticket.category);
      setPriority(ticket.priority);
    }
  }, [ticket]);

  if (!ticket) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(ticket.id, category, priority);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Triage Ticket">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Triage {ticket.ticketNumber}</h3>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-icon" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-group">
              <label className="field-label" htmlFor="triage-category">Category</label>
              <select
                id="triage-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Plumbing">Plumbing</option>
                <option value="Electrical">Electrical</option>
                <option value="Gas">Gas</option>
                <option value="Damp & Mould">Damp &amp; Mould</option>
                <option value="HVAC">HVAC</option>
                <option value="Carpentry">Carpentry</option>
                <option value="General">General Maintenance</option>
              </select>
            </div>

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="triage-priority">Priority Level</label>
              <select
                id="triage-priority"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Saving...' : 'Confirm Triage'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AssignTechnicianModalProps {
  ticket: Ticket | null;
  isReassign: boolean;
  technicians: TechnicianSummary[];
  loading: boolean;
  onClose: () => void;
  onSubmit: (ticketId: string, technicianId: string, isReassign: boolean) => Promise<void>;
}

export const AssignTechnicianModal: React.FC<AssignTechnicianModalProps> = ({
  ticket,
  isReassign,
  technicians,
  loading,
  onClose,
  onSubmit,
}) => {
  const [selectedId, setSelectedId] = useState('');

  useEscapeClose(Boolean(ticket), onClose);

  useEffect(() => {
    if (ticket && technicians.length > 0) {
      const currentAssigned = ticket.assignedTechnician?.id;
      const defaultTech = isReassign
        ? technicians.find((t) => t.id !== currentAssigned)?.id || technicians[0].id
        : technicians[0].id;
      setSelectedId(defaultTech);
    }
  }, [ticket, isReassign, technicians]);

  if (!ticket) return null;

  const selectedTech = technicians.find((t) => t.id === selectedId);
  const selectedHasHazard =
    selectedTech?.technicianProfile?.skills.some((s) => s.skill === 'HAZARD') ?? false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    await onSubmit(ticket.id, selectedId, isReassign);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Assign Technician">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            {isReassign ? 'Reassign' : 'Assign'} Technician &middot; {ticket.ticketNumber}
          </h3>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-icon" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
              {technicians.map((tech) => {
                const skills = tech.technicianProfile?.skills.map((s) => s.skill) || [];
                const isSelected = tech.id === selectedId;
                return (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => setSelectedId(tech.id)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border-subtle)',
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{tech.name}</span>
                        {isSelected && <Check size={14} style={{ color: 'var(--accent)' }} />}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{tech.email}</div>
                    </div>

                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {skills.length === 0 ? (
                        <span className="badge badge-neutral">GENERAL</span>
                      ) : (
                        skills.map((skill) => (
                          <span
                            key={skill}
                            className={`badge ${skill === 'HAZARD' ? 'badge-hazard' : 'badge-neutral'}`}
                          >
                            {skill}
                          </span>
                        ))
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {ticket.isHazard && selectedTech && !selectedHasHazard && (
              <div className="callout callout-warning">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Policy Notice:</strong> {selectedTech.name} does not hold the <strong>HAZARD</strong> certification. Assignment is allowed, but starting work on this hazard ticket will be blocked until a HAZARD-certified technician is assigned.
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading || !selectedId} className="btn btn-primary">
              {loading ? 'Saving...' : isReassign ? 'Confirm Reassignment' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ResolveModalProps {
  ticket: Ticket | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (ticketId: string, notes: string) => Promise<void>;
}

export const ResolveModal: React.FC<ResolveModalProps> = ({ ticket, loading, onClose, onSubmit }) => {
  const [notes, setNotes] = useState('Work completed and safety verified.');

  useEscapeClose(Boolean(ticket), onClose);

  useEffect(() => {
    if (ticket) setNotes('Work completed and safety verified.');
  }, [ticket]);

  if (!ticket) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(ticket.id, notes.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Resolve Ticket">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Resolve {ticket.ticketNumber}</h3>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-icon" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="resolve-notes">Resolution Notes</label>
              <textarea
                id="resolve-notes"
                rows={3}
                required
                className="textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-success">
              {loading ? 'Saving...' : 'Confirm Resolution'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MergeTicketModalProps {
  open: boolean;
  tickets: Ticket[];
  loading: boolean;
  onClose: () => void;
  onSubmit: (primaryId: string, duplicateId: string, reason: string) => Promise<void>;
}

export const MergeTicketModal: React.FC<MergeTicketModalProps> = ({
  open,
  tickets,
  loading,
  onClose,
  onSubmit,
}) => {
  const [primaryId, setPrimaryId] = useState('');
  const [duplicateId, setDuplicateId] = useState('');
  const [reason, setReason] = useState('Merged duplicate service request');

  useEscapeClose(open, onClose);

  if (!open) return null;

  const openTickets = tickets.filter((t) => t.status !== 'CLOSED');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryId || !duplicateId) return;
    await onSubmit(primaryId, duplicateId, reason.trim());
    setPrimaryId('');
    setDuplicateId('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Merge Duplicate Tickets">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Merge Duplicate Ticket</h3>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-icon" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-group">
              <label className="field-label" htmlFor="merge-primary">Primary Ticket (Retained)</label>
              <select
                id="merge-primary"
                className="select"
                required
                value={primaryId}
                onChange={(e) => setPrimaryId(e.target.value)}
              >
                <option value="">Select primary ticket...</option>
                {openTickets.map((t) => (
                  <option key={t.id} value={t.id}>{t.ticketNumber} — {t.title}</option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="merge-duplicate">Duplicate Ticket (Closed &amp; Consolidated)</label>
              <select
                id="merge-duplicate"
                className="select"
                required
                value={duplicateId}
                onChange={(e) => setDuplicateId(e.target.value)}
              >
                <option value="">Select duplicate ticket...</option>
                {openTickets
                  .filter((t) => t.id !== primaryId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>{t.ticketNumber} — {t.title}</option>
                  ))}
              </select>
            </div>

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="merge-reason">Audit Reason</label>
              <input
                id="merge-reason"
                type="text"
                className="input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={loading || !primaryId || !duplicateId} className="btn btn-warning">
              {loading ? 'Merging...' : 'Merge Tickets'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
