import { Star } from 'lucide-react';

export default function StarRating({
  rating = 0,
  max = 5,
  size = 16,
  interactive = false,
  onChange,
  className = '',
  name = 'rating',
}) {
  const handleKeyDown = (e, value) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onChange?.(value);
    }
  };

  return (
    <div
      className={`flex gap-1 ${className}`}
      role={interactive ? 'radiogroup' : 'img'}
      aria-label={interactive ? `Select rating out of ${max}` : `Rating: ${rating} out of ${max} stars`}
    >
      {Array.from({ length: max }, (_, i) => {
        const value = i + 1;
        const isFilled = i < rating;

        if (interactive) {
          return (
            <Star
              key={i}
              size={size}
              role="radio"
              aria-checked={isFilled}
              aria-label={`${value} star${value !== 1 ? 's' : ''}`}
              tabIndex={0}
              className={`cursor-pointer hover:text-gold focus:outline-none focus:ring-1 focus:ring-gold ${
                isFilled ? 'fill-gold text-gold' : 'text-text-muted'
              }`}
              onClick={() => onChange?.(value)}
              onKeyDown={(e) => handleKeyDown(e, value)}
            />
          );
        }

        return (
          <Star
            key={i}
            size={size}
            aria-hidden="true"
            className={isFilled ? 'fill-gold text-gold' : 'text-text-muted'}
          />
        );
      })}
    </div>
  );
}
