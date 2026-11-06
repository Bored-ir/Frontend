import type { HTMLAttributes } from 'react';

import { cn } from '../../lib/cn';

export type StatusTone = 'todo' | 'doing' | 'review' | 'done' | 'blocked';
export type PriorityTone = 'urgent' | 'high' | 'medium' | 'low';

const statusClass: Record<StatusTone, string> = {
  todo: 'bg-surface-2 text-text-muted',
  doing: 'bg-info-soft text-info-foreground',
  review: 'bg-warning-soft text-warning-foreground',
  done: 'bg-success-soft text-success-foreground',
  blocked: 'bg-danger-soft text-danger-foreground',
};

const priorityClass: Record<PriorityTone, string> = {
  urgent: 'bg-danger-soft text-danger-foreground',
  high: 'bg-warning-soft text-warning-foreground',
  medium: 'bg-accent-2/40 text-text',
  low: 'bg-surface-2 text-text-muted',
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: StatusTone | PriorityTone | 'neutral' | 'primary';
};

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  const toneClass =
    tone in statusClass
      ? statusClass[tone as StatusTone]
      : tone in priorityClass
        ? priorityClass[tone as PriorityTone]
        : tone === 'primary'
          ? 'bg-primary-soft text-primary-foreground'
          : 'bg-surface-2 text-text-muted';

  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-badge-x text-xs font-medium',
        toneClass,
        className,
      )}
      {...props}
    />
  );
}

export type PriorityChipProps = HTMLAttributes<HTMLSpanElement> & {
  priority: PriorityTone;
  label: string;
};

export function PriorityChip({ priority, label, className, ...props }: PriorityChipProps) {
  return (
    <span
      data-priority={priority}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
        priorityClass[priority],
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          priority === 'urgent' && 'bg-danger',
          priority === 'high' && 'bg-warning',
          priority === 'medium' && 'bg-accent',
          priority === 'low' && 'bg-text-muted',
        )}
      />
      {label}
    </span>
  );
}
