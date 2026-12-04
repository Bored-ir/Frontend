import { cn } from '../../lib/cn';

export type ProgressProps = {
  label: string;
  value?: number;
  max?: number;
  valueText?: string;
  className?: string;
  fillClassName?: string;
};
function progress(value: number | undefined, max: number) {
  const limit = Number.isFinite(max) && max > 0 ? max : 100;
  const current =
    value === undefined || !Number.isFinite(value)
      ? undefined
      : Math.min(limit, Math.max(0, value));
  return { limit, current, percent: current === undefined ? undefined : (current / limit) * 100 };
}
export function ProgressBar({
  label,
  value,
  max = 100,
  valueText,
  className,
  fillClassName,
}: ProgressProps) {
  const { limit, current, percent } = progress(value, max);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={current}
      aria-valuetext={valueText}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-2', className)}
    >
      <div
        className={cn(
          'h-full rounded-full bg-primary',
          percent === undefined && 'w-1/3 motion-safe:animate-pulse',
          fillClassName,
        )}
        style={percent !== undefined ? { width: percent + '%' } : undefined}
      />
    </div>
  );
}
export function ProgressRing({ label, value, max = 100, valueText, className }: ProgressProps) {
  const { limit, current, percent } = progress(value, max);
  const circumference = 2 * Math.PI * 26;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={current}
      aria-valuetext={valueText}
      className={cn('relative inline-grid size-20 shrink-0 place-items-center', className)}
    >
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={cn(
          'absolute inset-0 size-full -rotate-90',
          percent === undefined && 'motion-safe:animate-spin',
        )}
      >
        <circle cx="32" cy="32" r="26" fill="none" strokeWidth="6" className="stroke-surface-2" />
        <circle
          cx="32"
          cy="32"
          r="26"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - (percent ?? 25) / 100)}
          className="stroke-primary"
        />
      </svg>
      <span aria-hidden="true" className="text-sm font-semibold text-text">
        {percent === undefined ? '…' : Math.round(percent) + '%'}
      </span>
    </div>
  );
}
