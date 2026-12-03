import { AnimatePresence, motion } from 'framer-motion';

const statusStyles = {
  working: 'bg-working-bg text-working-text',
  weekly_off: 'bg-weekly_off-bg text-weekly_off-text',
  public_holiday: 'bg-public_holiday-bg text-public_holiday-text',
  leave: 'bg-leave-bg text-leave-text',
  comp_off: 'bg-comp_off-bg text-comp_off-text',
};

const labels = { working:'W', weekly_off:'OFF', public_holiday:'PH', leave:'L', comp_off:'CO' };

export default function StatusCell({ status = 'working', onClick, title, hasConflict = false }) {
  return (
    <span className="relative inline-flex">
      <AnimatePresence mode="wait" initial={false}>
        <motion.button
          key={status}
          type="button"
          title={title}
          onClick={onClick}
          initial={{ opacity: 0, scale: 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.82 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          className={`h-9 min-w-10 rounded-md px-1 text-[11px] font-bold transition-shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-link ${statusStyles[status] || statusStyles.working} ${hasConflict ? 'ring-2 ring-error-text ring-offset-1 ring-offset-card' : ''}`}
        >
          {labels[status] || 'W'}
        </motion.button>
      </AnimatePresence>
      {hasConflict && <span aria-label="Conflict" className="pointer-events-none absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-card bg-error-text" />}
    </span>
  );
}
