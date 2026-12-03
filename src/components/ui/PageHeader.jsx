export default function PageHeader({ title, description, children, eyebrow = 'Operations workspace' }) {
  return (
    <header className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-r from-active via-card to-active p-5 shadow-card sm:flex-row sm:items-center sm:px-6 sm:py-5">
      <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full bg-primary/10 blur-2xl" />
      <div className="relative min-w-0">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-link">{eyebrow}</p>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-text-muted">{description}</p>
      </div>
      {children && <div className="relative flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
