import { useId, type ButtonHTMLAttributes } from 'react';

import { cn } from '../../lib/cn';

export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
};

export function Switch({
  checked,
  onCheckedChange,
  label,
  hideLabel = false,
  id,
  className,
  disabled,
  ...props
}: SwitchProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <button
        id={fieldId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={hideLabel ? label : undefined}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors',
          'focus-visible:outline-none focus-visible:shadow-focus',
          'disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-primary' : 'bg-surface-2',
        )}
        {...props}
      >
        <span
          className={cn(
            'pointer-events-none size-5 rounded-full bg-surface shadow-sm transition-transform',
            checked ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0.5 rtl:-translate-x-0.5',
          )}
        />
      </button>
      {!hideLabel ? (
        <label htmlFor={fieldId} className="cursor-pointer text-sm text-text">
          {label}
        </label>
      ) : null}
    </div>
  );
}
