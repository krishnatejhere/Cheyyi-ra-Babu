import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Zap,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { supabase } from '../lib/supabase';
import { BrandMark } from './BrandMark';

type AuthMode = 'signin' | 'signup';

export function AuthLanding() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [resending, setResending] = useState(false);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoMessage(null);
    setPendingVerificationEmail(null);
    setOtpCode('');
  };

  const handleEmailAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    if (mode === 'signup' && password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) {
          setErrorMessage(error.message);
        } else if (data.user && (!data.user.identities || data.user.identities.length === 0)) {
          // Supabase returns a user with empty identities (and sends no email) when the email is already registered.
          setMode('signin');
          setInfoMessage(
            'An account with this email already exists. Sign in with your password or Continue with Google.'
          );
        } else if (!data.session) {
          setPendingVerificationEmail(trimmedEmail);
          setInfoMessage(
            `Verification email sent to ${trimmedEmail}. Click the confirmation link in your inbox (or enter the 6-digit OTP code below if configured).`
          );
        }
      }
    } catch {
      setErrorMessage('Unable to reach authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pendingVerificationEmail) return;

    const cleanToken = otpCode.trim();
    if (!cleanToken) {
      setErrorMessage('Enter the 6-digit verification code from your email.');
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: pendingVerificationEmail,
        token: cleanToken,
        type: 'email',
      });
      if (error) {
        setErrorMessage(error.message);
      }
    } catch {
      setErrorMessage('Unable to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail) return;

    setErrorMessage(null);
    setInfoMessage(null);
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: pendingVerificationEmail,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setInfoMessage(`Verification email resent to ${pendingVerificationEmail}. Check Spam/Promotions too.`);
      }
    } catch {
      setErrorMessage('Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setOauthLoading(true);

    try {
      if (Capacitor.isNativePlatform()) {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: 'com.cheyyirababu.app://auth/callback',
            skipBrowserRedirect: true,
          },
        });
        if (error) {
          setErrorMessage(error.message);
        } else if (data?.url) {
          await Browser.open({ url: data.url });
        } else {
          setErrorMessage('Failed to obtain Google OAuth URL.');
        }
        setOauthLoading(false);
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) {
        setErrorMessage(error.message);
        setOauthLoading(false);
      }
    } catch {
      setErrorMessage('Failed to initialize Google sign-in.');
      setOauthLoading(false);
    }
  };

  const isBusy = loading || oauthLoading || resending;

  return (
    <div className="bg-fintech-grid safe-top safe-bottom safe-x relative min-h-dvh overflow-x-hidden bg-[#09090B] text-zinc-100">
      {/* Subtle emerald & gold ambient glow */}
      <div
        className="pointer-events-none fixed inset-x-0 -top-40 mx-auto h-80 max-w-3xl rounded-full bg-emerald-500/10 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed right-0 bottom-0 h-72 w-72 rounded-full bg-amber-500/5 blur-[120px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col justify-between px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark size="md" />
            <div>
              <span className="block text-base font-bold tracking-tight text-zinc-50 sm:text-lg">
                Cheyyi ra babu
              </span>
              <span className="block font-mono text-[11px] tracking-wider text-zinc-500 uppercase">
                Execution Ledger
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-zinc-800 bg-[#121215] px-3 py-1.5 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10B981]" />
            <span className="font-mono text-xs text-zinc-300">REALTIME SYNC READY</span>
          </div>
        </header>

        {/* Main Hero + Auth Panel */}
        <main className="my-8 grid items-center gap-8 lg:my-12 lg:grid-cols-12 lg:gap-12">
          {/* Hero Section */}
          <section className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400">
              <Zap className="h-3.5 w-3.5" />
              <span className="font-mono tracking-wide uppercase">
                Zero-Lag Cross-Device Tasks
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl leading-[1.08] font-bold tracking-tight text-zinc-50 sm:text-5xl lg:text-[3.25rem]">
                Stop postponing.{' '}
                <span className="text-emerald-400">Cheyyi ra babu.</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                A high-speed personal execution ledger built for instant capture on web and
                Android. Every check-off reconciles across your devices in milliseconds.
              </p>
            </div>

            {/* Feature highlights */}
            <div className="grid gap-3 pt-1 sm:grid-cols-3">
              <div className="rounded-2xl border border-zinc-800/90 bg-[#121215]/90 p-4">
                <Zap className="mb-2.5 h-5 w-5 text-emerald-400" />
                <h2 className="text-sm font-semibold text-zinc-100">Optimistic Speed</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Instant task creation, toggles, and deletes with background API reconciliation.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/90 bg-[#121215]/90 p-4">
                <Smartphone className="mb-2.5 h-5 w-5 text-amber-400" />
                <h2 className="text-sm font-semibold text-zinc-100">Live Sync</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Supabase Realtime streams every update between browser and mobile instantly.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/90 bg-[#121215]/90 p-4">
                <ShieldCheck className="mb-2.5 h-5 w-5 text-emerald-400" />
                <h2 className="text-sm font-semibold text-zinc-100">JWT Secured</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Signed Supabase sessions verified directly by your Spring Boot REST ledger.
                </p>
              </div>
            </div>

            {/* Subtle fintech ledger preview strip (desktop/tablet) */}
            <div className="hidden rounded-2xl border border-zinc-800/80 bg-[#121215] p-4 sm:block">
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                <span className="font-mono text-xs tracking-wider text-zinc-400 uppercase">
                  Sample Ledger Snapshot
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
                  +100% SETTLED
                </span>
              </div>
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-zinc-800/70 bg-zinc-950/60 px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm text-zinc-400 line-through">
                      Ship Spring Boot JWT resource server
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-emerald-500">SYNCED</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-zinc-800/70 bg-zinc-950/60 px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="h-4 w-4 rounded-full border-2 border-amber-500/70" />
                    <span className="text-sm font-medium text-zinc-100">
                      Clear today&apos;s top 3 priorities
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-amber-400">ACTIVE</span>
                </div>
              </div>
            </div>
          </section>

          {/* Auth Card */}
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-zinc-800 bg-[#121215] p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.85)] sm:p-7">
              {/* Mode Switcher */}
              <div
                className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => handleModeChange('signin')}
                  disabled={isBusy}
                  className={`min-h-[40px] rounded-lg px-3 text-sm font-medium transition-colors ${
                    mode === 'signin'
                      ? 'bg-zinc-800 text-zinc-50 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => handleModeChange('signup')}
                  disabled={isBusy}
                  className={`min-h-[40px] rounded-lg px-3 text-sm font-medium transition-colors ${
                    mode === 'signup'
                      ? 'bg-zinc-800 text-zinc-50 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="mt-5">
                <h2 className="text-xl font-bold tracking-tight text-zinc-50">
                  {mode === 'signin' ? 'Access your ledger' : 'Open your ledger'}
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  {mode === 'signin'
                    ? 'Sign in to sync your tasks across devices.'
                    : 'Create an account to start executing tasks.'}
                </p>
              </div>

              {/* Google OAuth Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isBusy}
                className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-3 rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.08H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6.3 13.75A5.98 5.98 0 0 1 6 12c0-.61.11-1.2.3-1.75V7.61H2.89A10 10 0 0 0 2 12c0 1.61.39 3.14 1.09 4.39l3.21-2.64z"
                  />
                  <path
                    fill="#4285F4"
                    d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.01 14.74 2 12 2A10 10 0 0 0 2.89 7.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"
                  />
                </svg>
                <span>{oauthLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
              </button>

              {/* Divider */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-zinc-800" />
                <span className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase">
                  or email
                </span>
                <div className="h-px flex-1 bg-zinc-800" />
              </div>

              {/* Alerts */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
                >
                  {errorMessage}
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-300"
                >
                  {infoMessage}
                </div>
              )}

              {pendingVerificationEmail ? (
                <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="auth-otp"
                      className="mb-1.5 block text-xs font-medium tracking-wide text-zinc-300"
                    >
                      Verification Code (OTP)
                    </label>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={8}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter 6-digit code"
                      disabled={isBusy}
                      className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm tracking-widest text-zinc-100 placeholder-zinc-600 transition focus:border-emerald-500/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_24px_-6px_rgba(16,185,129,0.55)] transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{loading ? 'Verifying...' : 'Verify Code & Sign In'}</span>
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={isBusy}
                      className="font-medium text-emerald-400 transition hover:text-emerald-300 disabled:opacity-60"
                    >
                      {resending ? 'Resending...' : 'Resend verification email'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModeChange('signin')}
                      disabled={isBusy}
                      className="text-zinc-400 transition hover:text-zinc-200 disabled:opacity-60"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleEmailAuth} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="mb-1.5 block text-xs font-medium tracking-wide text-zinc-300"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        disabled={isBusy}
                        className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-3.5 pl-10 text-sm text-zinc-100 placeholder-zinc-600 transition focus:border-emerald-500/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="mb-1.5 block text-xs font-medium tracking-wide text-zinc-300"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          mode === 'signin' ? 'Enter your password' : 'Minimum 6 characters'
                        }
                        disabled={isBusy}
                        className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-11 pl-10 text-sm text-zinc-100 placeholder-zinc-600 transition focus:border-emerald-500/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_24px_-6px_rgba(16,185,129,0.55)] transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>
                      {loading
                        ? mode === 'signin'
                          ? 'Signing in...'
                          : 'Creating account...'
                        : mode === 'signin'
                          ? 'Sign In to Workspace'
                          : 'Create Free Account'}
                    </span>
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              )}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-900 pt-4 text-xs text-zinc-500">
          <span>Cheyyi ra babu &middot; Personal Execution Ledger</span>
          <span className="font-mono text-[11px] text-zinc-600">
            SUPABASE AUTH &bull; SPRING BOOT API
          </span>
        </footer>
      </div>
    </div>
  );
}
