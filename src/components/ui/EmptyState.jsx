export default function EmptyState({ title = 'Nothing here yet', description }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 text-center">
      <div className="mb-3 h-10 w-10 rounded-full bg-hover" />
      <h3 className="font-bold">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-text-muted">{description}</p>}
    </div>
  );
}
