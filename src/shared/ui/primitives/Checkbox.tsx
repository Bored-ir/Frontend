import { useId, type InputHTMLAttributes } from 'react';

import { cn } from '../../lib/cn';
import { CheckIcon } from './icons';

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  hideLabel?: boolean;
  shape?: 'square' | 'circle';
};

export function Checkbox({
  id,
  label,
  hideLabel = false,
  shape = 'square',
  className,
  disabled,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <label
      htmlFor={fieldId}
      className={cn(
        'inline-flex cursor-pointer items-center gap-2 text-sm text-text',
        disabled && 'cursor-not-allowed opacity-60',
        hideLabel && 'gap-0',
        className,
      )}
    >
      <span
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center',
          shape === 'circle' ? 'size-7' : 'size-choice',
        )}
      >
        <input
          id={fieldId}
          type="checkbox"
          disabled={disabled}
          aria-label={hideLabel ? label : undefined}
          className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          {...props}
        />
        <span
          className={cn(
            'pointer-events-none flex items-center justify-center border transition-colors',
            shape === 'circle'
              ? 'size-4 rounded-full border-text-muted bg-transparent'
              : 'size-choice rounded-sm border-border bg-bg',
            'peer-focus-visible:shadow-focus',
            'peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary',
          )}
        />
        <CheckIcon
          className={cn(
            'pointer-events-none absolute text-on-primary opacity-0 peer-checked:opacity-100',
            shape === 'circle' ? 'size-3' : 'size-3.5',
          )}
        />
      </span>
      {hideLabel ? <span className="sr-only">{label}</span> : label}
    </label>
  );
}
