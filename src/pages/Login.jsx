import { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';
import ThemeToggle from '../components/ui/ThemeToggle';
import BrandLogo from '../components/BrandLogo';
import useTheme from '../hooks/useTheme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { user, loading, authError, signInWithPassword, signUp } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState(() => (searchParams.get('recovery') === '1' ? 'recovery' : 'signin'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recoverySent, setRecoverySent] = useState(false);

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-background"><span role="status" aria-label="Loading session" className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" /></main>;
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

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-text">
      <div className="absolute right-4 top-4">
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </div>
      <section className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-5 flex justify-center">
            <BrandLogo size="medium" showTagline />
          </div>
          <h1 className="text-2xl font-bold">{isRecovery ? 'Reset your password' : isSignUp ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 text-sm text-text-muted">
            {isRecovery
              ? 'Enter your email and we’ll send you a secure reset link.'
              : isSignUp ? 'Register to access your roster workspace.' : 'Sign in to continue to your roster workspace.'}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          {(error || (!isRecovery && authError)) && (
            <p role="alert" className="mb-5 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text">
              {error || `Could not initialize authentication: ${authError}`}
            </p>
          )}
          {notice && (
            <p role="status" className="mb-5 rounded-xl border border-success-border bg-success-bg px-4 py-3 text-sm text-success-text">
              {notice}
            </p>
          )}
          {isRecovery && (
            <p className="mb-5 text-xs text-text-muted">
              Password reset links apply to Supabase Auth accounts.
            </p>
          )}

          {!recoverySent && <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email address</label>
              <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 focus-within:border-primary">
                <Mail size={17} className="shrink-0 text-text-muted" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm outline-none focus:ring-0"
                />
              </div>
            </div>

            {!isRecovery && <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">Password</label>
              <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 focus-within:border-primary">
                <LockKeyhole size={17} className="shrink-0 text-text-muted" />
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
                  className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm outline-none focus:ring-0"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="rounded-md p-1 text-text-muted hover:text-text"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>}

            {!isRecovery && !isSignUp && (
              <div className="-mt-2 text-right">
                <button
                  type="button"
                  onClick={() => changeMode('recovery')}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Please wait...' : isRecovery ? 'Send reset link' : isSignUp ? 'Create account' : 'Sign in'}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>}

          {isRecovery ? (
            <button
              type="button"
              onClick={() => changeMode('signin')}
              className="mt-6 flex w-full items-center justify-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft size={15} /> Back to sign in
            </button>
          ) : (
            <p className="mt-6 text-center text-sm text-text-muted">
              {isSignUp ? 'Already have an account?' : 'New to the workspace?'}{' '}
              <button
                type="button"
                onClick={() => changeMode(isSignUp ? 'signin' : 'signup')}
                className="font-semibold text-primary hover:underline"
              >
                {isSignUp ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          )}
        </div>
        <p className="mt-5 text-center text-xs text-text-muted">Your roster workspace is protected with Supabase Authentication.</p>
      </section>
    </main>
  );
}
