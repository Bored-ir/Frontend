import type { ReactNode } from 'react';
import { CalendarIcon } from '../primitives/icons';

export function SprintCalendarChip({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex min-h-button-md min-w-0 flex-wrap items-center gap-x-2 rounded-control bg-surface-2 px-3 py-1.5 text-xs font-semibold">
      <CalendarIcon aria-hidden="true" className="size-4 shrink-0 text-primary-foreground" />
      {children}
    </div>
  );
}
