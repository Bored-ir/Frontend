import { cn } from '../lib/cn';

/** Shared glassmorphism class bundles for panels, fields, and controls. */
export const glassPanelClass = cn(
  'border border-glass-border bg-glass shadow-glass backdrop-blur-glass',
  'supports-[backdrop-filter]:bg-glass',
);

export const glassPanelStrongClass = cn(
  'border border-glass-border bg-glass-strong shadow-glass backdrop-blur-glass',
);

export const glassFieldClass = cn(
  'border bg-glass-field shadow-sm backdrop-blur-glass',
  'focus-within:border-primary focus-within:shadow-focus',
);

export const glassControlClass = cn(
  'border bg-glass-field shadow-sm backdrop-blur-glass hover:bg-glass-strong',
);

export type UiSurface = 'solid' | 'glass';
