export default function Loading({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-40 items-center justify-center text-sm text-text-muted">
      <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary" />
      {label}
    </div>
  );
}
