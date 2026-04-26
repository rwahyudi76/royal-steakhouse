import { motion } from 'framer-motion';

const variants = {
  primary:
    'bg-gold text-obsidian-base font-semibold hover:bg-gold-container transition-colors',
  secondary:
    'border border-gold text-gold font-semibold hover:bg-gold hover:text-obsidian-base transition-colors',
  ghost:
    'text-gold font-medium hover:text-gold-container transition-colors',
  danger:
    'bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors',
};

const sizes = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-3 text-sm tracking-widest uppercase',
  lg: 'px-8 py-4 text-base tracking-widest uppercase',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  ...props
}) {
  return (
    <motion.button
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${variants[variant]} ${sizes[size]} font-sans disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
