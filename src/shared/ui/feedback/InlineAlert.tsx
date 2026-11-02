import { useId, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type InlineAlertProps = {
  title: string;
  children?: ReactNode;
  tone?: 'info' | 'success' | 'warning' | 'error';
  /** Use for newly produced feedback; static gallery examples stay silent. */
  announcement?: 'polite' | 'assertive' | 'off';
  action?: ReactNode;
};
const tones = {
  info: 'border-info bg-info-soft text-info-foreground',
  success: 'border-success bg-success-soft text-success-foreground',
  warning: 'border-warning bg-warning-soft text-warning-foreground',
  error: 'border-danger bg-danger-soft text-danger-foreground',
};
export function InlineAlert({
  title,
  children,
  tone = 'info',
  announcement = 'off',
  action,
}: InlineAlertProps) {
  const id = useId();
  return (
    <div
      role={
        announcement === 'assertive' ? 'alert' : announcement === 'polite' ? 'status' : undefined
      }
      aria-labelledby={id}
      className={cn('space-y-2 rounded-control border-s-4 p-4 text-sm', tones[tone])}
    >
      <p id={id} className="font-semibold">
        {title}
      </p>
      {children ? <div className="[overflow-wrap:anywhere]">{children}</div> : null}
      {action}
    </div>
  );
}
