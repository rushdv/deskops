import React from 'react';
import { Building2, MapPin, ShieldCheck, Wrench } from 'lucide-react';
import { Property, TechnicianSummary, Ticket } from '../../types';

interface DirectoryPanelProps {
  properties: Property[];
  technicians: TechnicianSummary[];
  tickets: Ticket[];
}

export const DirectoryPanel: React.FC<DirectoryPanelProps> = ({
  properties,
  technicians,
  tickets,
}) => {
  return (
    <div className="space-y-5">
      {/* Properties Portfolio */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Property Portfolio &amp; Units</h3>
            <p className="panel-subtitle">
              Registered tenant properties, active unit inventory, and open service request volume
            </p>
          </div>
          <span className="badge badge-neutral tabular-nums">
            {properties.length} Properties
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {properties.map((prop) => {
            const propTickets = tickets.filter((t) => t.property.id === prop.id);
            const openCount = propTickets.filter(
              (t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED'
            ).length;
            const hazardCount = propTickets.filter((t) => t.isHazard).length;

            return (
              <div
                key={prop.id}
                className="rounded-lg border p-4"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div
                      className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--accent)',
                      }}
                    >
                      <Building2 size={16} />
                    </div>
                    <div>
                      <div className="font-semibold text-[14.5px]" style={{ color: 'var(--text-primary)' }}>
                        {prop.name}
                      </div>
                      <div className="text-xs flex items-center gap-1 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        <MapPin size={12} />
                        <span>{prop.address}</span>
                      </div>
                    </div>
                  </div>
                  <span className="badge badge-neutral tabular-nums">{prop.code}</span>
                </div>

                <div
                  className="mt-4 pt-3 border-t flex items-center gap-4 text-xs tabular-nums"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  <span>
                    <strong>{prop.units.length}</strong> Units
                  </span>
                  <span>
                    <strong>{openCount}</strong> Open Tickets
                  </span>
                  {hazardCount > 0 && (
                    <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
                      {hazardCount} Hazard
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {prop.units.map((u) => (
                    <span
                      key={u.id}
                      className="rounded border px-2 py-0.5 text-[11.5px] font-medium"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {u.unitNumber}
                      {u.floor ? ` · Fl ${u.floor}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Field Technicians Roster */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Field Technician Roster</h3>
            <p className="panel-subtitle">
              Trade certifications, HAZARD compliance status, and live active ticket load
            </p>
          </div>
          <span className="badge badge-neutral tabular-nums">
            {technicians.length} Active Technicians
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Technician</th>
                <th>Contact</th>
                <th>Certifications &amp; Skills</th>
                <th>Active Workload</th>
                <th>Clearance</th>
              </tr>
            </thead>
            <tbody>
              {technicians.map((tech) => {
                const skills = tech.technicianProfile?.skills.map((s) => s.skill) || [];
                const hasHazard = skills.includes('HAZARD');
                const maxTickets = tech.technicianProfile?.maxActiveTickets || 5;
                const activeTickets = tickets.filter(
                  (t) =>
                    t.assignedTechnician?.id === tech.id &&
                    t.status !== 'RESOLVED' &&
                    t.status !== 'CLOSED'
                ).length;
                const pct = Math.min(100, Math.round((activeTickets / maxTickets) * 100));

                return (
                  <tr key={tech.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            border: '1px solid var(--border-strong)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {tech.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </span>
                        <div>
                          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {tech.name}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {tech.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="tabular-nums text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {tech.technicianProfile?.phone || '—'}
                    </td>

                    <td>
                      <div className="flex items-center gap-1.5 flex-wrap">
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
                    </td>

                    <td style={{ minWidth: '170px' }}>
                      <div className="flex items-center justify-between text-xs tabular-nums mb-1">
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {activeTickets} / {maxTickets} active
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>{pct}%</span>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{
                            width: `${Math.max(activeTickets > 0 ? 10 : 0, pct)}%`,
                            backgroundColor: pct >= 85 ? '#dc2626' : 'var(--accent)',
                          }}
                        />
                      </div>
                    </td>

                    <td>
                      {hasHazard ? (
                        <span className="badge badge-resolved">
                          <ShieldCheck size={12} />
                          Hazard Eligible
                        </span>
                      ) : (
                        <span className="badge badge-neutral">
                          <Wrench size={12} />
                          Standard Trade
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
