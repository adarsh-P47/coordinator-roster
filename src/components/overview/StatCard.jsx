import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Card from '../ui/Card';

export default function StatCard({
  label,
  value,
  hint,
  detail,
  action,
  icon: Icon,
  tone = 'indigo',
}) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));
  useEffect(() => {
    const controls = animate(count, value, { duration: 0.65, ease: 'easeOut' });
    return () => controls.stop();
  }, [count, value]);

  const toneClass = {
    indigo: 'bg-accent-indigo-bg text-accent-indigo-fg',
    teal: 'bg-accent-teal-bg text-accent-teal-fg',
    rose: 'bg-accent-rose-bg text-accent-rose-fg',
    amber: 'bg-accent-amber-bg text-accent-amber-fg',
    sky: 'bg-accent-sky-bg text-accent-sky-fg',
  }[tone];

  return (
    <Card whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} className="h-full">
      <div className="flex h-full min-h-[148px] flex-col justify-between gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-text-muted">{label}</p>
            <motion.p className="mt-2 text-3xl font-bold tabular-nums text-text">{rounded}</motion.p>
          </div>
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${toneClass}`}>
            <Icon size={19} />
          </span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <p className="text-xs text-text-muted">{hint}</p>
            {detail && <p className="mt-1 text-[11px] font-semibold text-text">{detail}</p>}
          </div>
          {action && (
            <Link
              to={action.to}
              className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-link transition-colors hover:bg-active hover:text-primary"
            >
              {action.label} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
