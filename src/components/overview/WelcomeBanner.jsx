import { CalendarDays, WandSparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../ui/Button';
import MonthPicker from '../roster/MonthPicker';

export default function WelcomeBanner({ month, onMonthChange, onGenerate, generating }) {
  const today = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="relative overflow-hidden rounded-2xl border border-primary/20 bg-brand-gradient p-5 text-white shadow-card sm:p-7"
    >
      <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
            <CalendarDays size={14} /> Operations workspace
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome back</h1>
          <p className="mt-2 text-sm text-white/75">{today}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-white/75">Selected month</p>
            <MonthPicker value={month} onChange={onMonthChange} />
          </div>
          <Button
            onClick={onGenerate}
            disabled={generating}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98, transition: { type: 'spring', stiffness: 500, damping: 25 } }}
            className="min-h-10"
          >
            <WandSparkles size={16} />
            {generating ? 'Generating...' : 'Generate roster'}
          </Button>
        </div>
      </div>
    </motion.section>
  );
}
