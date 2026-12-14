import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { authApi } from '@/services/api';
import { getSafeRedirectTarget } from '@/services/authStorage';
import { SplashScreen } from '../components/auth/SplashScreen';

const LoginMotionPreview = lazy(() => import('../components/auth/LoginMotionPreview'));

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { user, loginWithEmail, enterMarketingPreview } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') || params.get('to')) return false;
    try {
      return window.sessionStorage.getItem('kpi_splash_seen') !== '1';
    } catch {
      return false;
    }
  });
  const [splashExiting, setSplashExiting] = useState(false);
  const motionReady = !showSplash || splashExiting;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const redirectTarget = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return getSafeRedirectTarget(params.get('to'));
  }, []);

  useEffect(() => {
    if (user) navigate(redirectTarget, { replace: true });
    const errParam = new URLSearchParams(window.location.search).get('error');
    if (errParam) {
      const cleaned = errParam.trim().slice(0, 200);
      setError(cleaned || 'Authentication failed. Please sign in again.');
    }
  }, [user, navigate, redirectTarget]);

  const emailInvalid =
    emailTouched && email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter both your Komerce email and password to continue.');
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      navigate(redirectTarget, { replace: true });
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

  return (
    <>
      {showSplash && (
        <SplashScreen
          onStartExit={() => setSplashExiting(true)}
          onComplete={() => {
            setShowSplash(false);
            try {
              window.sessionStorage.setItem('kpi_splash_seen', '1');
            } catch {
              // ignore storage errors
            }
          }}
        />
      )}
      <div
        className={`min-h-screen lg:h-screen lg:overflow-hidden bg-canvas text-label-primary grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] transition-all duration-700 ease-out ${
          showSplash && !splashExiting ? 'scale-[0.97] opacity-70' : 'scale-100 opacity-100'
        }`}
      >
      {/* Left Motion-Only Panel (Lazy-Loaded Remotion React Code on Desktop Only) */}
      {isDesktop && (
        <section
          aria-label="Workspace motion preview"
          className="hidden lg:flex lg:col-span-6 xl:col-span-7 min-h-0 h-full items-center justify-center p-4 xl:p-6 bg-transparent overflow-hidden"
        >
          <div className="relative w-full h-full min-h-0 flex items-center justify-center pointer-events-none">
            <Suspense fallback={null}>
              <LoginMotionPreview mode={theme} motionReady={motionReady} />
            </Suspense>
          </div>
        </section>
      )}

      {/* Right Focused Auth Panel matching Figma Reference */}
      <main className="lg:col-span-6 xl:col-span-5 min-h-0 h-full overflow-y-auto flex flex-col justify-center items-center px-5 py-8 sm:px-8">
        <div className="w-full max-w-[440px] space-y-5">
          {/* Elevated Auth Card */}
          <div className="bg-surface border border-separator rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] p-7 sm:p-10 space-y-6">
            {/* Centered Header */}
            <div className="text-center space-y-2">
              <h1 className="text-[28px] sm:text-[30px] font-bold font-display tracking-tight text-label-primary leading-tight">
                Welcome Team <span aria-hidden="true">👋</span>
              </h1>
              <p className="text-[14px] text-label-secondary">
                Please sign-in to your account using komerce auth
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-sys-red/10 border border-sys-red/25 text-[13px] text-sys-red"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Email & Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[14px] font-medium text-label-primary mb-2"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="Input your Komerce email"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-surface dark:bg-surface-secondary border border-separator-strong text-[14px] text-label-primary placeholder:text-label-tertiary focus:outline-none focus:border-sys-blue focus:ring-2 focus:ring-sys-blue/20 transition-all"
                />
                {emailInvalid && (
                  <p className="text-[12px] text-sys-red mt-1.5">
                    Please enter a valid Komerce email address.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[14px] font-medium text-label-primary mb-2"
                >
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
                    placeholder="********"
                    className="w-full h-11 pl-3.5 pr-10 rounded-[12px] bg-surface dark:bg-surface-secondary border border-separator-strong text-[14px] text-label-primary placeholder:text-label-tertiary focus:outline-none focus:border-sys-blue focus:ring-2 focus:ring-sys-blue/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-label-tertiary hover:text-label-primary p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-[12px] bg-label-primary text-surface hover:opacity-90 active:scale-[0.99] font-medium text-[15px] inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Sign In</span>
                </button>
              </div>
            </form>

            {/* Centered "Or" Divider */}
            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-separator" />
              <span className="px-4 text-[13.5px] font-medium text-label-primary">
                Or
              </span>
              <div className="flex-1 border-t border-separator" />
            </div>

            {/* Full-Width Google SSO Button */}
            <a
              href={authApi.googleLoginUrl}
              className="w-full h-11 px-4 rounded-[12px] bg-surface-secondary/60 hover:bg-surface-secondary border border-separator-strong flex items-center justify-center gap-2.5 text-[14.5px] font-medium text-label-primary transition-colors"
            >
              <GoogleIcon />
              <span>Sign in with Google</span>
            </a>

            {/* Marketing Role Dummy Preview */}
            <div className="pt-2 border-t border-separator space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-label-tertiary">
                <Sparkles className="w-3.5 h-3.5 text-sys-blue" />
                <span>Preview Marketing Role (Dummy Data)</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await enterMarketingPreview('Marketing Lead');
                      navigate('/', { replace: true });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="h-10 px-3 rounded-[11px] bg-sys-blue/12 hover:bg-sys-blue/20 border border-sys-blue/30 text-[13px] font-semibold text-sys-blue transition-colors cursor-pointer disabled:opacity-50"
                >
                  Marketing Lead
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await enterMarketingPreview('Marketing');
                      navigate('/', { replace: true });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="h-10 px-3 rounded-[11px] bg-surface-secondary hover:bg-surface-tertiary border border-separator-strong text-[13px] font-semibold text-label-primary transition-colors cursor-pointer disabled:opacity-50"
                >
                  Marketing Staff
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 text-[12.5px] text-label-secondary">
            <Link
              to="/public/tickets"
              className="hover:text-label-primary hover:underline"
            >
              Support Ticket Portal
            </Link>
          </div>
        </div>
      </main>
    </div>
    </>
  );
}
