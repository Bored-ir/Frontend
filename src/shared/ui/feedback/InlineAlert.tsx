import { useId, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';

export type InlineAlertProps = {
  title: string;
  children?: ReactNode;
  tone?: 'info' | 'success' | 'warning' | 'error';
  /** Use for newly produced feedback; static gallery examples stay silent. */
  announcement?: 'polite' | 'assertive' | 'off';
  action?: ReactNode;
  surface?: UiSurface;
};
const tones = {
  info: {
    text: 'text-info-foreground',
    solid: 'border-info bg-info-soft',
    glass: 'border-s-info',
  },
  success: {
    text: 'text-success-foreground',
    solid: 'border-success bg-success-soft',
    glass: 'border-s-success',
  },
  warning: {
    text: 'text-warning-foreground',
    solid: 'border-warning bg-warning-soft',
    glass: 'border-s-warning',
  },
  error: {
    text: 'text-danger-foreground',
    solid: 'border-danger bg-danger-soft',
    glass: 'border-s-danger',
  },
};
export function InlineAlert({
  title,
  children,
  tone = 'info',
  announcement = 'off',
  action,
  surface = 'solid',
}: InlineAlertProps) {
  const id = useId();
  const style = tones[tone];
  return (
    <div
      role={
        announcement === 'assertive' ? 'alert' : announcement === 'polite' ? 'status' : undefined
      }
      aria-labelledby={id}
      className={cn(
        'space-y-2 rounded-control border-s-4 p-4 text-sm',
        style.text,
        surface === 'glass' ? cn(glassPanelClass, style.glass) : style.solid,
      )}
    >
      <p id={id} className="font-semibold">
        {title}
      </p>
      {children ? <div className="[overflow-wrap:anywhere]">{children}</div> : null}
      {action}
    </div>
  );
}
