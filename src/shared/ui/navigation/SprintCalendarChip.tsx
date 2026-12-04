import type { ReactNode } from 'react';
import { CalendarIcon } from '../primitives/icons';

export type SprintCalendar = {
  dates: { start_date: string; end_date: string };
  dateRange: string;
  day: number | null;
  duration: number;
};

export function SprintCalendarChip({
  children,
  className,
  iconClassName,
}: {
  children: ReactNode;
  className: string;
  iconClassName: string;
}) {
  return (
    <div className={className}>
      <CalendarIcon aria-hidden="true" className={iconClassName} />
      <bdi className="sprint-calendar-chip-label">{children}</bdi>
    </div>
  );
}
