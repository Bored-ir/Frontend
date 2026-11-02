import { useId, type InputHTMLAttributes } from 'react';

import { cn } from '../../lib/cn';

export type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
};

export function Radio({ id, label, className, disabled, ...props }: RadioProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <label
      htmlFor={fieldId}
      className={cn(
        'inline-flex cursor-pointer items-center gap-2 text-sm text-text',
        disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <span className="relative inline-flex size-choice shrink-0 items-center justify-center">
        <input
          id={fieldId}
          type="radio"
          disabled={disabled}
          className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          {...props}
        />
        <span
          className={cn(
            'pointer-events-none flex size-choice items-center justify-center rounded-full border border-border bg-bg',
            'peer-focus-visible:shadow-focus',
            'peer-checked:border-primary',
          )}
        />
        <span className="pointer-events-none absolute size-2.5 rounded-full bg-primary opacity-0 peer-checked:opacity-100" />
      </span>
      {label}
    </label>
  );
}
