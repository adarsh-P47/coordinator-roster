import { motion } from 'framer-motion';

export default function DashboardSection({ children, className = '' }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        show: { opacity: 1, y: 0, transition: { duration: 0.22 } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
