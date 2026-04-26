import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  { label, error, className = '', type = 'text', id: externalId, ...props },
  ref
) {
  const generatedId = useId();
  const id = externalId || generatedId;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="text-text-muted text-xs uppercase tracking-widest font-sans"
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        type={type}
        className="bg-transparent border-b border-text-muted focus:border-gold text-text-primary py-2 outline-none font-sans placeholder:text-text-muted/50 transition-colors"
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <span
          id={`${id}-error`}
          role="alert"
          className="text-red-400 text-xs font-sans mt-1"
        >
          {error}
        </span>
      )}
    </div>
  );
});

export default Input;
