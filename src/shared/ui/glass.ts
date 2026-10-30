import { cn } from '../lib/cn';

/** Shared glassmorphism class bundles for panels, fields, and controls. */
export const glassPanelClass = cn(
  'border border-glass-border bg-glass glass-sheen shadow-glass backdrop-blur-glass backdrop-saturate-150',
);

export const glassPanelStrongClass = cn(
  'border border-glass-border bg-glass-strong glass-sheen shadow-glass backdrop-blur-glass backdrop-saturate-150',
);

export const glassFieldClass = cn(
  'border bg-glass-field glass-sheen shadow-glass-field backdrop-blur-glass backdrop-saturate-150',
  'focus-within:border-primary focus-within:shadow-focus',
);

export const glassControlClass = cn(
  'border bg-glass-field glass-sheen shadow-glass-field backdrop-blur-glass backdrop-saturate-150 hover:bg-glass-strong',
);

export type UiSurface = 'solid' | 'glass';
