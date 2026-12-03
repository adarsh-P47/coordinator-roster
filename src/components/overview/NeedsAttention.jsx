import { ArrowUpRight } from 'lucide-react';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';

export default function NeedsAttention({ errors = [], brands = [], processes = [], onView }) {
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));
  const processNames = new Map(processes.map((process) => [process.id, process.name]));

  return (
    <Card title="Needs attention" className="flex h-full flex-col" action={<span className="rounded-full bg-error-bg px-2.5 py-1 text-xs font-bold text-error-text">{errors.length} errors</span>}>
      {errors.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState title="All clear" description="No coverage errors were found for this month." />
        </div>
      ) : (
        <div className="flex-1 divide-y divide-border">
          {errors.slice(0, 5).map((error) => (
            <div key={error.id} className="flex items-start gap-3 px-4 py-3">
              <span className={`mt-1 shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase ${error.severity === 'error' ? 'bg-error-bg text-error-text' : 'bg-warning-bg text-warning-text'}`}>
                {error.severity}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-text-muted">{error.date}</p>
                <p className="mt-0.5 truncate text-sm font-bold">{brandNames.get(error.brand) || error.brand} · {processNames.get(error.process) || error.process}</p>
                <p className="mt-1 text-xs leading-5 text-text-muted">{error.reason}</p>
              </div>
              <button type="button" onClick={() => onView(error.date)} className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-link hover:bg-hover">
                View <ArrowUpRight size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
