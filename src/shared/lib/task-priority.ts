export const taskPriorityValues = [
  'critical',
  'very_high',
  'high',
  'medium',
  'low',
  'very_low',
] as const;
export type TaskPriority = (typeof taskPriorityValues)[number];
export const taskPriorityConfig = {
  critical: {
    en: 'Critical',
    fa: 'بحرانی',
    order: 0,
    className: 'bg-danger-soft text-danger-foreground',
    dotClass: 'bg-danger',
  },
  very_high: {
    en: 'Very High',
    fa: 'بسیار زیاد',
    order: 1,
    className: 'bg-danger-soft text-danger-foreground',
    dotClass: 'bg-danger',
  },
  high: {
    en: 'High',
    fa: 'زیاد',
    order: 2,
    className: 'bg-warning-soft text-warning-foreground',
    dotClass: 'bg-warning',
  },
  medium: {
    en: 'Medium',
    fa: 'متوسط',
    order: 3,
    className: 'bg-accent-2/40 text-text',
    dotClass: 'bg-accent',
  },
  low: {
    en: 'Low',
    fa: 'کم',
    order: 4,
    className: 'bg-surface-2 text-text-muted',
    dotClass: 'bg-text-muted',
  },
  very_low: {
    en: 'Very Low',
    fa: 'بسیار کم',
    order: 5,
    className: 'bg-surface-2 text-text-muted',
    dotClass: 'bg-text-muted',
  },
} satisfies Record<
  TaskPriority,
  { en: string; fa: string; order: number; className: string; dotClass: string }
>;
