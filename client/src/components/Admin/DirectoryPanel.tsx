import React from 'react';
import { Building2, MapPin } from 'lucide-react';
import { Property, TechnicianSummary, Ticket } from '../../types';
import { ClearanceIndicator, HazardTag, SkillTag } from '../Common/StatusIndicators';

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

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {properties.map((prop) => {
            const propTickets = tickets.filter((t) => t.property.id === prop.id);
            const openCount = propTickets.filter(
              (t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED'
            ).length;
            const hazardCount = propTickets.filter((t) => t.isHazard).length;

            return (
              <div
                key={prop.id}
                className="rounded-lg border p-5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-9 h-9 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--accent)',
                      }}
                    >
                      <Building2 size={17} />
                    </div>
                    <div>
                      <div className="font-semibold text-[15px]" style={{ color: 'var(--text-primary)' }}>
                        {prop.name}
                      </div>
                      <div className="text-[12.5px] flex items-center gap-1 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        <MapPin size={12} />
                        <span>{prop.address}</span>
                      </div>
                    </div>
                  </div>
                  <span className="badge badge-neutral tabular-nums">{prop.code}</span>
                </div>

                <div
                  className="mt-4 pt-3.5 border-t flex items-center gap-4 text-[12.5px] tabular-nums"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  <span>
                    <strong>{prop.units.length}</strong> Units
                  </span>
                  <span>
                    <strong>{openCount}</strong> Open Tickets
                  </span>
                  {hazardCount > 0 && <HazardTag />}
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2">
                  {prop.units.map((u) => (
                    <span
                      key={u.id}
                      className="rounded-[5px] border px-2.5 py-1 text-xs font-medium"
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
                          <SkillTag skill="GENERAL" />
                        ) : (
                          skills.map((skill) => <SkillTag key={skill} skill={skill} />)
                        )}
                      </div>
                    </td>

                    <td style={{ minWidth: '170px' }}>
                      <div className="flex items-center justify-between text-xs tabular-nums mb-1.5">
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
                      <ClearanceIndicator hazardEligible={hasHazard} />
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
