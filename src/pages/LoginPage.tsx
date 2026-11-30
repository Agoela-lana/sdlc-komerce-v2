import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Layers, Sparkles, Ticket, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../lib/api';
import { Button, inputClass, labelClass } from '../components/ui/Primitives';

export function LoginPage() {
  const { user, loginWithEmail, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
    const errParam = new URLSearchParams(window.location.search).get('error');
    if (errParam) setError(decodeURIComponent(errParam));
  }, [user, navigate]);

  const emailInvalid = emailTouched && email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter both your work email and password to continue.');
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Check your credentials or verify the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    await enterDemoMode('Lead');
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[420px] space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[14px] bg-gradient-to-br from-[#007AFF] to-[#5856D6] flex items-center justify-center text-white shadow-md mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-[22px] font-semibold text-[var(--label-primary)] font-display">
            Log in to KPI Workspace
          </h1>
          <p className="text-[13.5px] text-[var(--label-secondary)]">
            SDLC execution, sprints, QA, and quarterly KPI tracking.
          </p>
        </div>

        {/* Main Auth Sheet */}
        <div className="apple-card p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--sys-red)]/10 border border-[var(--sys-red)]/25 text-[13px] text-[var(--sys-red)]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* OAuth Providers matching backend /auth/google/login & /auth/clickup/login */}
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={authApi.googleLoginUrl}
              className="h-10 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] border border-[var(--separator)] flex items-center justify-center gap-2 text-[13px] font-medium text-[var(--label-primary)] transition-colors"
            >
              <span className="w-4 h-4 rounded-full bg-white text-[#4285F4] font-bold text-[11px] flex items-center justify-center shadow-xs">
                G
              </span>
              Google
            </a>
            <a
              href={authApi.clickupLoginUrl}
              className="h-10 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] border border-[var(--separator)] flex items-center justify-center gap-2 text-[13px] font-medium text-[var(--label-primary)] transition-colors"
            >
              <span className="w-4 h-4 rounded-full bg-[#7B68EE] text-white font-bold text-[10px] flex items-center justify-center">
                C
              </span>
              ClickUp
            </a>
          </div>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-[var(--separator)]" />
            <span className="px-3 text-[11.5px] text-[var(--label-tertiary)] uppercase tracking-wider">
              or Komerce account
            </span>
            <div className="flex-1 border-t border-[var(--separator)]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className={labelClass}>
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                placeholder="name@komerce.id"
                className={inputClass}
              />
              {emailInvalid && (
                <p className="text-[12px] text-[var(--sys-red)] mt-1">
                  Please enter a valid email address.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--label-tertiary)] hover:text-[var(--label-primary)] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Log in
            </Button>
          </form>

          {/* Clearly Labeled Sample Data Preview Option */}
          <div className="pt-3 border-t border-[var(--separator)] space-y-2.5">
            <Button type="button" variant="secondary" size="md" className="w-full" onClick={handleDemo}>
              <Sparkles className="w-4 h-4 text-[var(--sys-blue)]" />
              Explore UI with Sample Data
            </Button>
            <p className="text-[11.5px] text-center text-[var(--label-tertiary)]">
              Preview all views offline with sample data, or sign in above to connect directly to{' '}
              <span className="font-mono-code">/api/v1</span>.
            </p>
          </div>
        </div>

        {/* Public Support Ticket Portal Link */}
        <div className="text-center">
          <Link
            to="/public/tickets"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--sys-blue)] hover:underline"
          >
            <Ticket className="w-4 h-4" />
            Submit or track a public support ticket →
          </Link>
        </div>
      </div>
    </div>
  );
}
