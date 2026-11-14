import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';

export type StatCardProps = {
  label: string;
  value: ReactNode;
  unit?: string;
  supportingText?: ReactNode;
  icon?: ReactNode;
  surface?: UiSurface;
  density?: 'compact' | 'comfortable';
};
export function StatCard({
  label,
  value,
  unit,
  supportingText,
  icon,
  surface = 'solid',
  density = 'comfortable',
}: StatCardProps) {
  return (
    <div
      className={cn(
        'min-w-0 space-y-2 rounded-card',
        surface === 'glass' ? glassPanelClass : 'border border-border bg-surface shadow-sm',
        density === 'compact' ? 'p-3' : 'p-5',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-text-muted">{label}</p>
        <span aria-hidden="true">{icon}</span>
      </div>
      <p className="break-words text-2xl font-semibold text-text">
        {value} {unit ? <span className="text-sm font-normal text-text-muted">{unit}</span> : null}
      </p>
      {supportingText ? (
        <p className="text-xs text-text-muted [overflow-wrap:anywhere]">{supportingText}</p>
      ) : null}
    </div>
  );
}
