import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

function Toast({ message, type, onClose }) {
  const styles = {
    success: 'border-success-border bg-success-bg text-success-text',
    error: 'border-danger-border bg-danger-bg text-danger-text',
    info: 'border-accent-sky-fg/30 bg-accent-sky-bg text-accent-sky-fg',
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`flex w-full max-w-sm items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm shadow-card ${styles[type]}`}
    >
      <span className="pt-0.5">{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification" className="shrink-0 rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10">
        <X size={16} />
      </button>
    </motion.div>
  );
}

export function ToastViewport() {
  const { items, dismiss } = useToast();
  return (
    <div role="region" aria-label="Notifications" className="pointer-events-none fixed right-4 top-[76px] z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:right-6 sm:top-[84px]">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <div className="pointer-events-auto" key={item.id}>
            <Toast {...item} onClose={() => dismiss(item.id)} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
