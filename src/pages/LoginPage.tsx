import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Player, type PlayerRef } from '@remotion/player';
import { Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { usePageTransition } from '../context/TransitionContext';
import { authApi } from '../lib/api';
import { KomerceSDLCScene } from '../components/auth/motion/KomerceSDLCComposition';
import { SplashScreen } from '../components/auth/SplashScreen';
import { TIMING } from '../components/auth/motion/theme';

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
  const { user, loginWithEmail, enterDemoMode } = useAuth();
  const { theme } = useTheme();
  const { isTransitioning, triggerPixelCascade } = usePageTransition();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);
  const playerRef = useRef<PlayerRef>(null);
  const motionReady = !showSplash || splashExiting;

  useEffect(() => {
    if (!motionReady) return;
    const player = playerRef.current;
    if (player) {
      player.seekTo(0);
      player.play();
    }
  }, [motionReady]);

  useEffect(() => {
    if (user && !isTransitioning) navigate('/', { replace: true });
    const errParam = new URLSearchParams(window.location.search).get('error');
    if (errParam) setError(decodeURIComponent(errParam));
  }, [user, isTransitioning, navigate]);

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
      triggerPixelCascade(() => navigate('/', { replace: true }));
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
    triggerPixelCascade(() => navigate('/', { replace: true }));
  };

  const motionProps = useMemo(() => ({ mode: theme }), [theme]);

  return (
    <>
      {showSplash && (
        <SplashScreen
          onStartExit={() => setSplashExiting(true)}
          onComplete={() => setShowSplash(false)}
        />
      )}
      <div
        className={`min-h-screen lg:h-screen lg:overflow-hidden bg-[var(--bg-canvas)] text-[var(--label-primary)] grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] transition-all duration-700 ease-out ${
          showSplash && !splashExiting ? 'scale-[0.97] opacity-70' : 'scale-100 opacity-100'
        }`}
      >
      {/* Left Motion-Only Panel (Live Remotion React Code — Transparent Background) */}
      <section
        aria-label="Workspace motion preview"
        className="hidden lg:flex lg:col-span-6 xl:col-span-7 min-h-0 h-full items-center justify-center p-4 xl:p-6 bg-transparent overflow-hidden"
      >
        <div className="relative w-full h-full min-h-0 flex items-center justify-center pointer-events-none">
          <Player
            ref={playerRef}
            component={KomerceSDLCScene}
            inputProps={motionProps}
            compositionWidth={1080}
            compositionHeight={1920}
            fps={TIMING.fps}
            durationInFrames={TIMING.durationInFrames}
            autoPlay={motionReady}
            initiallyMuted
            loop
            controls={false}
            clickToPlay={false}
            acknowledgeRemotionLicense
            style={{
              width: '100%',
              height: '100%',
              background: 'transparent',
            }}
          />
        </div>
      </section>

      {/* Right Focused Auth Panel matching Figma Reference */}
      <main className="lg:col-span-6 xl:col-span-5 min-h-0 h-full overflow-y-auto flex flex-col justify-center items-center px-5 py-8 sm:px-8">
        <div className="w-full max-w-[440px] space-y-5">
          {/* Elevated Auth Card */}
          <div className="bg-[var(--bg-surface)] border border-[var(--separator)] rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] p-7 sm:p-10 space-y-6">
            {/* Centered Header */}
            <div className="text-center space-y-2">
              <h1 className="text-[28px] sm:text-[30px] font-bold font-display tracking-tight text-[var(--label-primary)] leading-tight">
                Welcome Team <span aria-hidden="true">👋</span>
              </h1>
              <p className="text-[14px] text-[var(--label-secondary)]">
                Please sign-in to your account using komerce auth
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--sys-red)]/10 border border-[var(--sys-red)]/25 text-[13px] text-[var(--sys-red)]"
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
                  className="block text-[14px] font-medium text-[var(--label-primary)] mb-2"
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
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[var(--bg-surface)] dark:bg-[var(--bg-surface-secondary)] border border-[var(--separator-strong)] text-[14px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all"
                />
                {emailInvalid && (
                  <p className="text-[12px] text-[var(--sys-red)] mt-1.5">
                    Please enter a valid Komerce email address.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[14px] font-medium text-[var(--label-primary)] mb-2"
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
                    className="w-full h-11 pl-3.5 pr-10 rounded-[12px] bg-[var(--bg-surface)] dark:bg-[var(--bg-surface-secondary)] border border-[var(--separator-strong)] text-[14px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--label-tertiary)] hover:text-[var(--label-primary)] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-[12px] bg-[var(--label-primary)] text-[var(--bg-surface)] hover:opacity-90 active:scale-[0.99] font-medium text-[15px] inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Sign In</span>
                </button>
              </div>
            </form>

            {/* Centered "Or" Divider */}
            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-[var(--separator)]" />
              <span className="px-4 text-[13.5px] font-medium text-[var(--label-primary)]">
                Or
              </span>
              <div className="flex-1 border-t border-[var(--separator)]" />
            </div>

            {/* Full-Width Google SSO Button */}
            <a
              href={authApi.googleLoginUrl}
              className="w-full h-11 px-4 rounded-[12px] bg-[var(--bg-surface-secondary)]/60 hover:bg-[var(--bg-surface-secondary)] border border-[var(--separator-strong)] flex items-center justify-center gap-2.5 text-[14.5px] font-medium text-[var(--label-primary)] transition-colors"
            >
              <GoogleIcon />
              <span>Sign in with Google</span>
            </a>
          </div>

          {/* Quiet Footer Links (outside card to keep card 100% faithful to design) */}
          <div className="flex items-center justify-center gap-3 text-[12.5px] text-[var(--label-secondary)]">
            <button
              type="button"
              onClick={handleDemo}
              className="hover:text-[var(--label-primary)] hover:underline cursor-pointer"
            >
              Preview with Sample Data
            </button>
            <span className="text-[var(--label-quaternary)]">·</span>
            <Link
              to="/public/tickets"
              className="hover:text-[var(--label-primary)] hover:underline"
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
