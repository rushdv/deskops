import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardList,
  LogOut,
  Mail,
  Menu,
  Moon,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { UserSession } from '../../types';
import { ROLE_LABELS } from '../../lib/format';
import { ThemeMode } from '../../hooks/useTheme';
import { DeskOpsLogo } from '../Common/DeskOpsLogo';

export type NavSection = 'tickets' | 'directory' | 'analytics' | 'audit' | 'dlq' | 'inbound';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  badgeTone?: 'neutral' | 'danger';
}

interface AppShellProps {
  user: UserSession;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  socketConnected: boolean;
  loading: boolean;
  openTicketCount: number;
  failedJobsCount?: number;
  onRefresh: () => void;
  onNewRequest?: () => void;
  onSignOut: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const SECTION_TITLES: Record<NavSection, string> = {
  tickets: 'Service Requests',
  directory: 'Properties & Team',
  analytics: 'Operations Analytics',
  audit: 'Audit Log',
  dlq: 'Queue & Worker Health',
  inbound: 'Inbound Email Gateway',
};

export const AppShell: React.FC<AppShellProps> = ({
  user,
  activeSection,
  onSelectSection,
  socketConnected,
  loading,
  openTicketCount,
  failedJobsCount = 0,
  onRefresh,
  onNewRequest,
  onSignOut,
  theme,
  onToggleTheme,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user.role === 'ORGANISATION_ADMIN';

  const operationsNav: NavItem[] = isAdmin
    ? [
        {
          id: 'tickets',
          label: 'Tickets',
          icon: <ClipboardList size={16} />,
          badge: openTicketCount > 0 ? openTicketCount : undefined,
        },
        {
          id: 'directory',
          label: 'Properties & Team',
          icon: <Building2 size={16} />,
        },
        {
          id: 'analytics',
          label: 'Analytics',
          icon: <BarChart3 size={16} />,
        },
      ]
    : [
        {
          id: 'tickets',
          label: user.role === 'TECHNICIAN' ? 'Assigned Tickets' : 'My Requests',
          icon: <ClipboardList size={16} />,
          badge: openTicketCount > 0 ? openTicketCount : undefined,
        },
      ];

  const systemNav: NavItem[] = isAdmin
    ? [
        {
          id: 'audit',
          label: 'Audit Log',
          icon: <ShieldCheck size={16} />,
        },
        {
          id: 'dlq',
          label: 'Queue Health',
          icon: <Activity size={16} />,
          badge: failedJobsCount > 0 ? failedJobsCount : undefined,
          badgeTone: failedJobsCount > 0 ? 'danger' : 'neutral',
        },
        {
          id: 'inbound',
          label: 'Inbound Email',
          icon: <Mail size={16} />,
        },
      ]
    : [];

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    setSidebarOpen(false);
  };

  const pageHeading =
    activeSection === 'tickets'
      ? user.role === 'ORGANISATION_ADMIN'
        ? 'Service Desk & Triage'
        : user.role === 'TECHNICIAN'
          ? 'Technician Workbench'
          : 'Maintenance Requests'
      : SECTION_TITLES[activeSection];

  const renderNavGroup = (label: string, items: NavItem[]) => (
    <>
      <div className="sidebar-section-label">{label}</div>
      <nav className="sidebar-nav">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavClick(item.id)}
            className={`sidebar-link justify-between ${activeSection === item.id ? 'active' : ''}`}
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              {item.icon}
              <span className="truncate">{item.label}</span>
            </span>
            {typeof item.badge === 'number' && (
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none ${
                  item.badgeTone === 'danger'
                    ? 'bg-red-500/20 text-red-200 border border-red-400/30'
                    : 'bg-slate-700/70 text-slate-200'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </>
  );

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Primary Navigation">
        <div className="overflow-y-auto">
          <div className="sidebar-brand" style={{ justifyContent: 'space-between' }}>
            <DeskOpsLogo
              size={30}
              tone="light"
              subtitle={user.organisationName || 'Greenfield Facilities'}
            />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="mobile-menu-btn"
              aria-label="Close navigation menu"
              style={{
                backgroundColor: 'transparent',
                borderColor: 'rgba(148, 163, 184, 0.2)',
                color: 'var(--sidebar-text)',
              }}
            >
              <X size={16} />
            </button>
          </div>

          {renderNavGroup('Operations', operationsNav)}
          {systemNav.length > 0 && renderNavGroup('System', systemNav)}
        </div>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="flex items-center gap-2.5">
              <div
                aria-hidden="true"
                className="w-7 h-7 rounded-full bg-blue-600/25 border border-blue-400/30 text-blue-200 flex items-center justify-center text-xs font-semibold shrink-0"
              >
                {user.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="user-card-name truncate">{user.name}</div>
                <div className="user-card-meta truncate">{ROLE_LABELS[user.role]}</div>
              </div>
            </div>
            {user.unitLabel && <div className="user-card-meta mt-2">{user.unitLabel}</div>}
            {user.skills && user.skills.length > 0 && (
              <div className="user-card-tags">
                {user.skills.map((skill) => (
                  <span
                    key={skill}
                    className={`sidebar-tag ${skill === 'HAZARD' ? 'hazard' : ''}`}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button type="button" onClick={onSignOut} className="signout-btn">
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h2 className="topbar-title">{pageHeading}</h2>
            </div>
          </div>

          <div className="topbar-actions">
            <div
              className="inline-flex items-center gap-1.5 px-2 text-xs font-medium"
              style={{ color: socketConnected ? 'var(--success)' : 'var(--text-muted)' }}
              title={socketConnected ? 'Real-time WebSocket synced' : 'Standard HTTP mode'}
            >
              {socketConnected ? <Radio size={13} /> : <WifiOff size={13} />}
              <span>{socketConnected ? 'Synced' : 'Standard'}</span>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="btn btn-secondary btn-icon"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="btn btn-secondary"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>

            {onNewRequest && (
              <button type="button" onClick={onNewRequest} className="btn btn-primary">
                <Plus size={15} />
                <span>New Request</span>
              </button>
            )}
          </div>
        </header>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
};
