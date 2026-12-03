import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';
import BrandLogo from '../components/BrandLogo';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const productFeatures = [
  {
    icon: Layers3,
    title: 'Pod & Brand Coverage',
    description: 'Track real-time shift readiness across 5 pods and 15 brands.',
  },
  {
    icon: ShieldCheck,
    title: 'Conflict & Leave Detection',
    description: 'Catch overlapping shifts, weekly offs, and leave gaps before they affect schedules.',
  },
  {
    icon: MessageCircle,
    title: 'Built-In Roster Assistant',
    description: 'Query staff availability, leaves, and holidays directly inside the workspace.',
  },
];

const operationalStats = [
  { value: '35', label: 'Staff' },
  { value: '5', label: 'Pods' },
  { value: '15', label: 'Brands' },
  { value: '94%', label: 'Coverage health' },
];

export default function Login() {
  const { user, loading, authError, signInWithPassword, signUp } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mode, setMode] = useState(() => (searchParams.get('recovery') === '1' ? 'recovery' : 'signin'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recoverySent, setRecoverySent] = useState(false);

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-white">
        <LoaderCircle role="status" aria-label="Loading session" className="h-8 w-8 animate-spin text-[#111827]" />
      </main>
    );
  }

  if (user) {
    return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  }

  const isSignUp = mode === 'signup';
  const isRecovery = mode === 'recovery';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    const normalizedEmail = email.trim();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (isRecovery) {
      setBusy(true);
      try {
        const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (recoveryError) {
          setError(recoveryError.message);
        } else {
          setRecoverySent(true);
          setNotice('Check your email for a password reset link.');
        }
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Unable to send a password reset email.');
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    if (isSignUp && password.length < 6) {
      setError('Your password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      const { data, error: authRequestError } = isSignUp
        ? await signUp({ email: normalizedEmail, password })
        : await signInWithPassword({ email: normalizedEmail, password });

      if (authRequestError) {
        setError(authRequestError.message);
      } else if (isSignUp && !data.session) {
        setNotice('Account created. Check your email to confirm your account, then sign in.');
        setMode('signin');
        setPassword('');
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
    setRecoverySent(false);
    if (nextMode !== 'recovery' && searchParams.has('recovery')) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.delete('recovery');
        return next;
      }, { replace: true });
    }
  }

  const modeKey = isRecovery ? 'recovery' : isSignUp ? 'signup' : 'signin';

  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen bg-white text-[#111827]">
        <div className="grid min-h-screen lg:grid-cols-12">
          <section className="relative flex min-h-screen flex-col justify-center bg-white px-5 py-12 sm:px-10 lg:col-span-5 lg:px-10 xl:px-14">
            <div className="mx-auto w-full max-w-sm">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
              >
                <div className="mb-8 flex items-center gap-2.5">
                  <BrandLogo size="medium" showWordmark={false} />
                  <div className="flex flex-col leading-tight">
                    <span className="text-base font-bold text-[#111827]">Coordinator</span>
                    <span className="mt-0.5 text-xs text-[#6B7280]">Smart Roster Management</span>
                  </div>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-[1.75rem]">
                  {isRecovery ? 'Reset your password' : isSignUp ? 'Create your account' : 'Sign in to your account'}
                </h1>
                <p className="mt-2 text-sm leading-6 text-[#4B5563]">
                  {isRecovery
                    ? 'Enter your email and we’ll send you a secure reset link.'
                    : isSignUp
                      ? 'Create an account to access your roster workspace.'
                      : 'Enter your work email and password to continue.'}
                </p>

                <div className="mt-7 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={modeKey}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                    >
                      {(error || (!isRecovery && authError)) && (
                        <p role="alert" className="mb-5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-sm leading-5 text-[#374151]">
                          {error || `Could not initialize authentication: ${authError}`}
                        </p>
                      )}
                      {notice && (
                        <p role="status" aria-live="polite" className="mb-5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-sm leading-5 text-[#374151]">
                          {notice}
                        </p>
                      )}
                      {isRecovery && (
                        <p className="mb-5 text-xs leading-5 text-[#6B7280]">
                          Password reset links apply to Supabase Auth accounts.
                        </p>
                      )}

                      {!recoverySent && (
                        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                          <div>
                            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#374151]">
                              Email address
                            </label>
                            <div className="flex h-11 items-center gap-3 rounded-lg border border-[#D1D5DB] bg-white px-3.5 transition focus-within:border-[#111827] focus-within:ring-2 focus-within:ring-[#111827]/10">
                              <Mail size={17} aria-hidden="true" className="shrink-0 text-[#6B7280]" />
                              <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                autoFocus
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="you@company.com"
                                className="h-full min-w-0 flex-1 border-0 bg-white text-sm text-[#111827] outline-none placeholder:text-[#9CA3AF] focus:ring-0"
                              />
                            </div>
                          </div>

                          {!isRecovery && (
                            <div>
                              <div className="mb-1.5 flex items-center justify-between gap-3">
                                <label htmlFor="password" className="text-sm font-medium text-[#374151]">Password</label>
                                {!isSignUp && (
                                  <button
                                    type="button"
                                    onClick={() => changeMode('recovery')}
                                    className="text-xs font-medium text-[#4B5563] hover:text-[#111827] hover:underline"
                                  >
                                    Forgot password?
                                  </button>
                                )}
                              </div>
                              <div className="flex h-11 items-center gap-3 rounded-lg border border-[#D1D5DB] bg-white px-3.5 transition focus-within:border-[#111827] focus-within:ring-2 focus-within:ring-[#111827]/10">
                                <LockKeyhole size={17} aria-hidden="true" className="shrink-0 text-[#6B7280]" />
                                <input
                                  id="password"
                                  name="password"
                                  type={showPassword ? 'text' : 'password'}
                                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                                  required
                                  minLength={isSignUp ? 6 : undefined}
                                  value={password}
                                  onChange={(event) => setPassword(event.target.value)}
                                  placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
                                  className="h-full min-w-0 flex-1 border-0 bg-white text-sm text-[#111827] outline-none placeholder:text-[#9CA3AF] focus:ring-0"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowPassword((visible) => !visible)}
                                  className="rounded-md p-1.5 text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
                                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                              </div>
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={busy}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 text-sm font-semibold text-white transition hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {busy ? (
                              <>
                                <LoaderCircle size={17} className="animate-spin" />
                                {isRecovery ? 'Sending reset link...' : isSignUp ? 'Creating account...' : 'Signing in...'}
                              </>
                            ) : (
                              <>
                                {isRecovery ? 'Send reset link' : isSignUp ? 'Create account' : 'Sign in'}
                                <ArrowRight size={16} />
                              </>
                            )}
                          </button>
                        </form>
                      )}

                      {isRecovery ? (
                        <button
                          type="button"
                          onClick={() => changeMode('signin')}
                          className="mt-5 flex w-full items-center justify-center gap-2 text-sm font-medium text-[#4B5563] transition hover:text-[#111827]"
                        >
                          <ArrowLeft size={15} /> Back to sign in
                        </button>
                      ) : (
                        <p className="mt-5 text-center text-sm text-[#6B7280]">
                          {isSignUp ? 'Already have an account?' : 'New to the workspace?'}{' '}
                          <button
                            type="button"
                            onClick={() => changeMode(isSignUp ? 'signin' : 'signup')}
                            className="font-medium text-[#374151] hover:text-[#111827] hover:underline"
                          >
                            {isSignUp ? 'Sign in' : 'Create an account'}
                          </button>
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <p className="mt-5 text-center text-xs text-[#6B7280]">
                  Secure access for your roster workspace
                </p>
              </motion.div>
            </div>
          </section>

          <aside className="relative hidden overflow-hidden border-l border-[#E5E7EB] bg-[#F3F4F6] px-10 py-14 lg:col-span-7 lg:flex lg:items-center xl:px-16">
            <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full border border-[#E5E7EB]" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-32 h-[34rem] w-[34rem] rounded-full border border-[#E5E7EB]" />
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: 'easeOut' }}
              className="relative mx-auto w-full max-w-[660px]"
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#374151]">
                SMART ROSTER MANAGEMENT
              </div>
              <h2 className="max-w-[620px] text-4xl font-bold leading-[1.13] tracking-tight text-[#111827] xl:text-[2.9rem]">
                Clear shift planning, pod coverage, and leave tracking.
              </h2>
              <p className="mt-5 max-w-[570px] text-base leading-7 text-[#4B5563]">
                Manage multi-pod and multi-brand teams in one structured workspace—spot coverage gaps early, prevent shift overlaps, and monitor daily staffing status.
              </p>

              <div className="mt-8 space-y-5">
                {productFeatures.map(({ icon: Icon, title, description }) => (
                  <div key={title} className="flex gap-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563]">
                      <Icon size={19} strokeWidth={1.8} />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#111827]">{title}</h3>
                      <p className="mt-1 max-w-[490px] text-sm leading-5 text-[#4B5563]">{description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-9 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#6B7280]">OPERATIONS OVERVIEW</p>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">Workspace at a glance</p>
                  </div>
                  <span className="rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-xs font-medium text-[#4B5563]">
                    Daily snapshot
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {operationalStats.map(({ value, label }) => (
                    <div key={label} className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-3">
                      <p className="text-xl font-bold tracking-tight text-[#111827]">{value}</p>
                      <p className="mt-1 text-[11px] leading-4 text-[#6B7280]">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </aside>

          <section className="border-t border-[#E5E7EB] bg-[#F3F4F6] px-5 py-8 sm:px-10 lg:hidden">
            <div className="mx-auto max-w-[600px]">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-[#374151]">SMART ROSTER MANAGEMENT</p>
              <h2 className="mt-2 text-lg font-bold leading-snug text-[#111827]">
                Clear shift planning, pod coverage, and leave tracking.
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {operationalStats.map(({ value, label }) => (
                  <div key={label} className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5">
                    <p className="text-base font-bold text-[#111827]">{value}</p>
                    <p className="text-[10px] text-[#6B7280]">{label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-5 text-[#4B5563]">
                Pod and brand coverage · Conflict detection · Built-in roster assistant
              </p>
            </div>
          </section>
        </div>
      </main>
    </MotionConfig>
  );
}
