import Card from '../ui/Card';

export default function CoverageHealth({ covered, total, gaps }) {
  const percentage = total > 0 ? Math.round((covered / total) * 100) : 100;
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percentage / 100);

  return (
    <Card title="Coverage health">
      <div className="flex min-h-52 flex-col items-center justify-center p-5">
        <div className="relative h-32 w-32">
          <svg viewBox="0 0 100 100" className="-rotate-90" role="img" aria-label={`${percentage}% coverage`}>
            <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--color-border)" strokeWidth="9" />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="var(--color-link)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-700"
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <span className="text-2xl font-bold">{percentage}%</span>
          </div>
        </div>
        <p className="mt-2 text-sm font-semibold text-text-muted">Required process-days covered</p>
        <p className={`mt-1 text-sm font-bold ${gaps ? 'text-error-text' : 'text-working-text'}`}>
          {gaps} {gaps === 1 ? 'gap' : 'gaps'} · {covered} of {total} covered
        </p>
      </div>
    </Card>
  );
}
