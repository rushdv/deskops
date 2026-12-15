import React, { useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';
import { DeskOpsLogo } from '../components/Common/DeskOpsLogo';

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
    role: 'Technician · HAZARD',
  },
  {
    name: 'Charlie Tech',
    email: 'tech2@greenfield.com',
    role: 'Technician · General',
  },
  {
    name: 'Rachel Resident',
    email: 'resident@greenfield.com',
    role: 'Resident · Apt 4B',
  },
];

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
    <div className="min-h-screen flex bg-white dark:bg-[#090d16] text-slate-900 dark:text-slate-100">
      {/* Left Editorial Architectural Panel */}
      <aside
        className="hidden lg:flex lg:w-[52%] relative overflow-hidden bg-slate-950 flex-col justify-between p-10"
        aria-label="DeskOps Property Operations"
      >
        <img
          src="/images/deskops-facade.jpg"
          alt="Contemporary residential and commercial building facade at dusk"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/20 to-slate-950/85"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <DeskOpsLogo size={32} tone="light" />
        </div>

        <div className="relative z-10 max-w-md">
          <p className="text-[19px] font-medium leading-snug tracking-[-0.015em] text-white/95">
            Facilities maintenance and property operations across residential and commercial portfolios.
          </p>
          <div className="mt-5 pt-4 border-t border-white/15 flex items-center gap-3 text-xs text-slate-300/85 tabular-nums">
            <span>Greenfield Facilities</span>
            <span aria-hidden="true">&middot;</span>
            <span>6 Properties</span>
            <span aria-hidden="true">&middot;</span>
            <span>2,000 Units</span>
          </div>
        </div>
      </aside>

      {/* Right Borderless Authentication Column */}
      <main className="flex-1 flex flex-col min-h-screen px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <DeskOpsLogo size={28} tone={theme === 'dark' ? 'light' : 'dark'} />
          </div>
          <div className="hidden lg:block" />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1623] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center py-8">
          <div className="w-full max-w-[360px]">
            <div className="mb-7">
              <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-slate-900 dark:text-slate-50">
                Sign in
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Enter your work email and password to open your workspace.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-[13px] text-red-700 dark:text-red-300"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@greenfield.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0f1623] px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-600/15 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0f1623] pl-3.5 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-600/15 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                ref={submitRef}
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 text-sm font-medium transition-colors disabled:opacity-55 cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            {/* Compact Demo Access Grid */}
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800/90">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                  Demo accounts &middot; click to fill
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Greenfield
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {SANDBOX_ACCOUNTS.map((acc) => {
                  const selected = email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => handleFillAccount(acc.email)}
                      className={`text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {acc.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {acc.role}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
