import { motion } from 'framer-motion';

export default function Card({ children, className = '', title, action, whileHover, whileTap }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      whileHover={whileHover}
      whileTap={whileTap}
      className={`rounded-2xl border border-border/80 bg-card shadow-card ${className}`}
    >
      {(title || action) && (
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          {title && <h2 className="text-base font-bold text-text">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </motion.section>
  );
}
