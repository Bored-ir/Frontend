import type { HTMLAttributes } from 'react';

import { taskPriorityConfig, type TaskPriority } from '../../lib/task-priority';
import { cn } from '../../lib/cn';

export type StatusTone = 'todo' | 'doing' | 'review' | 'done' | 'blocked';
export type PriorityTone = TaskPriority | 'urgent';

const statusClass: Record<StatusTone, string> = {
  todo: 'bg-surface-2 text-text-muted',
  doing: 'bg-info-soft text-info-foreground',
  review: 'bg-warning-soft text-warning-foreground',
  done: 'bg-success-soft text-success-foreground',
  blocked: 'bg-danger-soft text-danger-foreground',
};

const priorityClass: Record<PriorityTone, string> = {
  critical: taskPriorityConfig.critical.className,
  very_high: taskPriorityConfig.very_high.className,
  high: taskPriorityConfig.high.className,
  medium: taskPriorityConfig.medium.className,
  low: taskPriorityConfig.low.className,
  very_low: taskPriorityConfig.very_low.className,
  urgent: taskPriorityConfig.critical.className,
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
          priority === 'urgent' ? 'bg-danger' : taskPriorityConfig[priority].dotClass,
        )}
      />
      {label}
    </span>
  );
}
