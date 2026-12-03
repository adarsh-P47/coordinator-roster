import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ui/ThemeToggle';
import useTheme from '../hooks/useTheme';

export default function ResetPassword() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [checkingSession, setCheckingSession] = useState(true);
  const [canReset, setCanReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setCanReset(true);
      }
    });

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          setError(sessionError.message);
          return;
        }
        if (data.session) setCanReset(true);
      })
      .catch((sessionError) => {
        if (active) {
          setError(sessionError instanceof Error ? sessionError.message : 'Unable to verify your password reset session.');
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (newPassword.length < 6) {
      setError('Your password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) {
        setError(updateError.message);
        return;
      }

      setUpdated(true);
      setNotice('Your password has been updated. Sign in with your new password.');
      const { error: signOutError } = await signOut();
      if (signOutError) {
        setError(`Your password was updated, but signing out failed: ${signOutError.message}`);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update your password.');
    } finally {
      setBusy(false);
    }
  }

  async function returnToSignIn() {
    setError('');
    if (user) {
      try {
        const { error: signOutError } = await signOut();
        if (signOutError) {
          setError(`Password updated, but unable to sign out: ${signOutError.message}`);
          return;
        }
      } catch (signOutError) {
        setError(signOutError instanceof Error ? signOutError.message : 'Unable to sign out.');
        return;
      }
    }
    window.location.assign('/login');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-text">
      <div className="absolute right-4 top-4">
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </div>
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        <div className="mb-8 text-center">
          <div className="mb-5 flex justify-center">
            <BrandLogo size="medium" showTagline />
          </div>
          <h1 className="text-2xl font-bold">{updated ? 'Password updated' : 'Choose a new password'}</h1>
          <p className="mt-2 text-sm text-text-muted">
            {updated ? 'Your account is ready to use with the new password.' : 'Enter and confirm your new password.'}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          {error && (
            <p role="alert" className="mb-5 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mb-5 rounded-xl border border-success-border bg-success-bg px-4 py-3 text-sm text-success-text">
              {notice}
            </p>
          )}

          {checkingSession ? (
            <div className="grid min-h-24 place-items-center">
              <span role="status" aria-label="Checking password reset link" className="h-7 w-7 animate-spin rounded-full border-2 border-border border-t-primary" />
            </div>
          ) : updated ? (
            <button
              type="button"
              onClick={returnToSignIn}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
            >
              <ArrowLeft size={16} /> Back to sign in
            </button>
          ) : canReset ? (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold">New password</label>
                <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 focus-within:border-primary">
                  <LockKeyhole size={17} className="shrink-0 text-text-muted" />
                  <input
                    id="new-password"
                    name="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="At least 6 characters"
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm outline-none focus:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((visible) => !visible)}
                    className="rounded-md p-1 text-text-muted hover:text-text"
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  >
                    {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-semibold">Confirm password</label>
                <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 focus-within:border-primary">
                  <LockKeyhole size={17} className="shrink-0 text-text-muted" />
                  <input
                    id="confirm-password"
                    name="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your new password"
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm outline-none focus:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    className="rounded-md p-1 text-text-muted hover:text-text"
                    aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? 'Updating password...' : 'Update password'}
                {!busy && <ArrowRight size={16} />}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-text-muted">
                {isLocalhost
                  ? 'A valid password reset link from your email or an active Supabase session is required. When testing locally, request a reset email here and open its link in this same browser.'
                  : 'A valid password reset link from your email or an active Supabase session is required. Your reset link may have expired; request a new one to continue.'}
              </p>
              <Link to="/login?recovery=1" className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-dark">
                Request a new reset email <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="flex w-full items-center justify-center gap-2 text-sm font-semibold text-primary hover:underline">
                <ArrowLeft size={15} /> Back to sign in
              </Link>
            </div>
          )}
        </div>
      </motion.section>
    </main>
  );
}
