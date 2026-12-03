import { motion } from 'framer-motion';
import Card from '../ui/Card';
import { Link } from 'react-router-dom';

export default function CoverageHealth({ covered, total, gaps, processBreakdown = [] }) {
  const percentage = total > 0 ? Math.round((covered / total) * 100) : 100;
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percentage / 100);

  return (
    <Card title="Coverage health" className="flex h-full flex-col justify-between">
      <div className="flex flex-1 flex-col items-center p-5">
        <div className="relative h-32 w-32">
          <svg viewBox="0 0 100 100" className="-rotate-90" role="img" aria-label={`${percentage}% coverage`}>
            <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--color-border)" strokeWidth="9" />
            <motion.circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="var(--color-link)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={false}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 0.7, ease: 'easeInOut' }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <span className="text-2xl font-bold text-text">{percentage}%</span>
          </div>
        </div>
        <p className="mt-2 text-sm font-semibold text-text-muted">Required process-days covered</p>
        <p className={`mt-1 text-sm font-bold ${gaps ? 'text-error-text' : 'text-working-text'}`}>
          {gaps} {gaps === 1 ? 'gap' : 'gaps'} · {covered} of {total} covered
        </p>
        <div className="mt-auto w-full border-t border-border pt-3">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-text-muted">Process breakdown</h3>
          <div className="space-y-2.5">
            {processBreakdown.map((process) => {
              const processPercentage = process.total ? Math.round((process.covered / process.total) * 100) : 0;
              return (
                <div key={process.name}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-text">{process.name}</span>
                    <span className="shrink-0 tabular-nums text-text-muted">{process.covered} / {process.total}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-hover">
                    <motion.div
                      initial={false}
                      animate={{ width: `${processPercentage}%` }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className={`h-full rounded-full ${processPercentage === 100 ? 'bg-working-text' : 'bg-warning-text'}`}
                    />
                  </div>
                </div>
              );
            })}
            {!processBreakdown.length && <p className="text-xs text-text-muted">No process coverage data.</p>}
          </div>
          <Link to="/roster" className="mt-3 inline-flex rounded-md py-1 text-xs font-semibold text-link transition-colors hover:text-primary">
            View full roster <span aria-hidden="true" className="ml-1">→</span>
          </Link>
        </div>
      </div>
    </Card>
  );
}
