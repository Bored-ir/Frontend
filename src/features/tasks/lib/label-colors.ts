import type { TaskLabelColor } from '../types/task-types';

export const labelColorStyles: Record<
  TaskLabelColor,
  { fill: string; pattern: string; label: string }
> = {
  green: { fill: '#1f7a4d', pattern: 'solid', label: 'Green' },
  yellow: { fill: '#c2a11a', pattern: 'dots', label: 'Yellow' },
  orange: { fill: '#d97706', pattern: 'diagonal', label: 'Orange' },
  red: { fill: '#c24141', pattern: 'cross', label: 'Red' },
  purple: { fill: '#7c5ce6', pattern: 'solid', label: 'Purple' },
  blue: { fill: '#2563eb', pattern: 'horizontal', label: 'Blue' },
  sky: { fill: '#0ea5e9', pattern: 'dots', label: 'Sky' },
  lime: { fill: '#65a30d', pattern: 'diagonal', label: 'Lime' },
  pink: { fill: '#db2777', pattern: 'cross', label: 'Pink' },
  black: { fill: '#3f3f46', pattern: 'horizontal', label: 'Black' },
};

export function labelToneClass(color: TaskLabelColor, colorblind: boolean): string {
  const base = 'card-label-chip';
  return colorblind ? `${base} card-label-chip--${color} card-label-chip--pattern` : `${base} card-label-chip--${color}`;
}
