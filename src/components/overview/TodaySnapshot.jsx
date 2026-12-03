import { BriefcaseBusiness, CalendarOff, Sparkles, Sun } from 'lucide-react';
import { motion } from 'framer-motion';
import Card from '../ui/Card';

const items = [
  { key: 'working', label: 'Working', icon: BriefcaseBusiness, iconClass: 'bg-working-bg text-working-text' },
  { key: 'weekly_off', label: 'Weekly off', icon: CalendarOff, iconClass: 'bg-weekly_off-bg text-weekly_off-text' },
  { key: 'leave', label: 'Leave', icon: Sun, iconClass: 'bg-leave-bg text-leave-text' },
  { key: 'public_holiday', label: 'Holiday', icon: Sparkles, iconClass: 'bg-public_holiday-bg text-public_holiday-text' },
];

export default function TodaySnapshot({ date, entries = [], totalStaff }) {
  const counts = entries.filter((entry) => entry.date === date).reduce((result, entry) => {
    result[entry.status] = (result[entry.status] || 0) + 1;
    return result;
  }, {});
  const staffCount = totalStaff ?? new Set(entries.map((entry) => entry.employee)).size;

  return (
    <Card
      className="flex h-full flex-col justify-between"
      title={(
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span>Today&apos;s snapshot</span>
          <span className="text-xs font-medium text-text-muted">{staffCount} total staff</span>
        </span>
      )}
      action={(
        <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-text-muted">
          {date}
        </span>
      )}
    >
      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.05 } } }}
        className="grid flex-1 grid-cols-2 gap-3 p-4"
      >
        {items.map(({ key, label, icon: Icon, iconClass }) => {
          const count = counts[key] || 0;
          const percentage = staffCount ? Math.round((count / staffCount) * 100) : 0;
          return (
            <motion.div
              key={key}
              variants={{
                hidden: { opacity: 0, y: 6 },
                show: { opacity: 1, y: 0, transition: { duration: 0.2 } },
              }}
              className="rounded-xl border border-border bg-background/60 p-4 transition-all hover:border-primary/40 dark:bg-card/80"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</p>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}>
                  <Icon size={16} strokeWidth={2} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-text">{count}</p>
              <p className="mt-1 text-xs text-text-muted">{percentage}% of {staffCount}</p>
            </motion.div>
          );
        })}
      </motion.div>
    </Card>
  );
}
