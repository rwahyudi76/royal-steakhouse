export default function Card({
  children,
  featured = false,
  className = '',
  onClick,
  ...props
}) {
  return (
    <div
      onClick={onClick}
      className={`bg-obsidian-surface border ${
        featured ? 'border-gold' : 'border-obsidian-border'
      } p-6 ${onClick ? 'cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
