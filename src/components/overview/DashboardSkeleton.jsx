export default function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading overview" role="status">
      <div className="h-52 animate-pulse rounded-2xl bg-hover" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-xl bg-hover" />)}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-64 animate-pulse rounded-xl bg-hover" />)}
      </div>
    </div>
  );
}
