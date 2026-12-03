import type { ReactNode } from 'react';
import { CalendarIcon } from '../primitives/icons';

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
