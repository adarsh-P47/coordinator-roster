import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect } from 'react';
import Card from '../ui/Card';

export default function StatCard({ label, value, hint, icon: Icon, tone = 'indigo' }) {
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
    <Card>
      <div className="flex items-start justify-between gap-3 p-5">
        <div>
          <p className="text-sm font-semibold text-text-muted">{label}</p>
          <motion.p className="mt-2 text-3xl font-bold tabular-nums">{rounded}</motion.p>
          <p className="mt-1 text-xs text-text-muted">{hint}</p>
        </div>
        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${toneClass}`}><Icon size={19} /></span>
      </div>
    </Card>
  );
}
