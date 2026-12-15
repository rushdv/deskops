import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  Mail,
  Moon,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
  loading: boolean;
  error: string | null;
  onClearError: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const SANDBOX_ACCOUNTS = [
  {
    name: 'Alice Admin',
    email: 'admin@greenfield.com',
    role: 'Organisation Admin',
  },
  {
    name: 'Bob Technician',
    email: 'tech@greenfield.com',
    role: 'Technician (HAZARD Certified)',
  },
  {
    name: 'Charlie Tech',
    email: 'tech2@greenfield.com',
    role: 'Technician (General)',
  },
  {
    name: 'Rachel Resident',
    email: 'resident@greenfield.com',
    role: 'Resident (Apt 4B)',
  },
];

const LIFECYCLE_LABELS = ['New', 'Triaged', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

export const LoginPage: React.FC<LoginPageProps> = ({
  onLogin,
  loading,
  error,
  onClearError,
  theme,
  onToggleTheme,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const submitRef = useRef<HTMLButtonElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogin(email.trim(), password);
  };

  const handleFillAccount = (accountEmail: string) => {
    onClearError();
    setEmail(accountEmail);
    setPassword('Password123!');
    submitRef.current?.focus();
  };

  return (
    <div className="login-split">
      {/* Left Slate Branding & Operations Overview Panel */}
      <aside className="login-brand-pane" aria-label="DeskOps Overview">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="brand-mark" style={{ width: '36px', height: '36px', fontSize: '17px' }}>
            D
          </div>
          <div>
            <div style={{ fontSize: '17px', fontWeight: 700, color: '#f8fafc', letterSpacing: '-0.02em' }}>
              DeskOps
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
              Property &amp; Facilities Service Desk
            </div>
          </div>
        </div>

        <div className="login-brand-body">
          <h1 className="login-brand-heading">Structured Maintenance Operations</h1>
          <p className="login-brand-sub">
            Multi-tenant ticketing, technician dispatch, and compliance auditing for residential and commercial property teams.
          </p>

          <div className="login-arch-card">
            <div>
              <div className="login-pipeline-label">Ticket State Workflow</div>
              <div className="login-pipeline">
                {LIFECYCLE_LABELS.map((step, idx) => (
                  <React.Fragment key={step}>
                    <span className="login-pipeline-step">
                      <span className="login-pipeline-dot" />
                      {step}
                    </span>
                    {idx < LIFECYCLE_LABELS.length - 1 && (
                      <ArrowRight size={12} style={{ color: '#64748b' }} />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="login-feature-list">
              <div className="login-feature-row">
                <div className="login-feature-icon">
                  <Building2 size={15} />
                </div>
                <div>
                  <div className="login-feature-title">Tenant-Scoped Access</div>
                  <div className="login-feature-desc">
                    Separate workspaces and permissions for Organisation Admins, Field Technicians, and Residents.
                  </div>
                </div>
              </div>

              <div className="login-feature-row">
                <div className="login-feature-icon">
                  <ShieldAlert size={15} />
                </div>
                <div>
                  <div className="login-feature-title">Hazard Dispatch Policy</div>
                  <div className="login-feature-desc">
                    Damp, gas, and electrical issues auto-escalate to URGENT and require HAZARD certification before work starts.
                  </div>
                </div>
              </div>

              <div className="login-feature-row">
                <div className="login-feature-icon">
                  <FileCheck2 size={15} />
                </div>
                <div>
                  <div className="login-feature-title">Immutable Audit Trail</div>
                  <div className="login-feature-desc">
                    Every status transition, reassignment, comment, and duplicate merge is recorded in sequence.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="login-brand-footer">
          <span>Greenfield Facilities</span>
          <span>Harrowfield Compliance &middot; Phase 1 v1.0</span>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="login-form-pane">
        <button
          type="button"
          onClick={onToggleTheme}
          className="btn btn-secondary btn-sm login-theme-toggle"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <div className="login-container">
          <div className="panel" style={{ padding: '28px 26px' }}>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, letterSpacing: '-0.02em' }}>
                Sign in to your workspace
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Use your organisation credentials to access your role portal.
              </p>
            </div>

            {error && (
              <div className="callout callout-danger" style={{ marginBottom: '16px' }} role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="login-email">
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={15}
                    style={{
                      position: 'absolute',
                      left: '11px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="name@organisation.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input"
                    style={{ paddingLeft: '34px' }}
                  />
                </div>
              </div>

              <div className="field-group" style={{ marginBottom: '18px' }}>
                <label className="field-label" htmlFor="login-password">
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={15}
                    style={{
                      position: 'absolute',
                      left: '11px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input"
                    style={{ paddingLeft: '34px', paddingRight: '38px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'inline-flex',
                    }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                ref={submitRef}
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: '100%', padding: '9px 14px' }}
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          </div>

          <div className="panel" style={{ padding: '16px 18px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
              }}
            >
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--text-muted)',
                }}
              >
                Demo Credentials (Click to Fill)
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Greenfield Facilities</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {SANDBOX_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="sandbox-row"
                  onClick={() => handleFillAccount(acc.email)}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {acc.name}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{acc.email}</div>
                  </div>
                  <span className="badge badge-neutral">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
