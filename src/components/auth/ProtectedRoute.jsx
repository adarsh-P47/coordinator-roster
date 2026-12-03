import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Loading from '../ui/Loading';

export default function ProtectedRoute({ children }) {
  const { user, loading, authError } = useAuth();
  const location = useLocation();

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-background"><Loading label="Checking your session..." /></main>;
  }

  if (authError) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4">
        <p role="alert" className="max-w-lg rounded-xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text">
          Could not initialize authentication: {authError}. Please reload the page and try again.
        </p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
