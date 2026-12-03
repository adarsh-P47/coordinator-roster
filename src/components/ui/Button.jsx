import { motion } from 'framer-motion';

export default function Button({ children, variant = 'primary', type = 'button', className = '', ...props }) {
  const variants = {
    primary: 'bg-brand-gradient brand-glow text-on-primary hover:brightness-110',
    secondary: 'border border-border bg-card text-text hover:bg-hover',
    danger: 'bg-danger-button text-on-primary hover:brightness-90',
    ghost: 'text-text-muted hover:bg-hover',
  };
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      type={type}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
