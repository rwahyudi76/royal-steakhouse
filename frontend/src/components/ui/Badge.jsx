const colorMap = {
  gold: 'bg-gold/20 text-gold border-gold/30',
  red: 'bg-red-500/20 text-red-400 border-red-500/30',
  green: 'bg-green-500/20 text-green-400 border-green-500/30',
  gray: 'bg-obsidian-muted/50 text-text-secondary border-obsidian-border',
  blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
};

export default function Badge({
  children,
  color = 'gold',
  className = '',
}) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 text-xs uppercase tracking-wider font-sans font-semibold border ${colorMap[color]} ${className}`}
    >
      {children}
    </span>
  );
}
