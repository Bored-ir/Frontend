import { useMemo, useState } from 'react';

import { cn } from '../../lib/cn';
import { Button } from '../primitives/Button';
import { ChevronLeftIcon, ChevronRightIcon } from '../primitives/icons';

export type DatePickerProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
  className?: string;
};

const weekdayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function DatePicker({ value, onChange, className }: DatePickerProps) {
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(value ?? new Date()));
  const [draft, setDraft] = useState<Date | null>(value);

  const cells = useMemo(() => {
    const first = startOfMonth(visibleMonth);
    const startOffset = first.getDay();
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const result: Array<Date | null> = [];
    for (let i = 0; i < startOffset; i += 1) result.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      result.push(new Date(first.getFullYear(), first.getMonth(), day));
    }
    while (result.length % 7 !== 0) result.push(null);
    return result;
  }, [visibleMonth]);

  const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(
    visibleMonth,
  );

  return (
    <div className={cn('w-72 rounded-xl border border-border bg-surface p-3 shadow-sm', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          className="size-8"
          onClick={() =>
            setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))
          }
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        <p className="text-sm font-semibold text-text">{monthLabel}</p>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next month"
          className="size-8"
          onClick={() =>
            setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))
          }
        >
          <ChevronRightIcon className="size-4" />
        </Button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[0.7rem] font-medium text-text-muted">
        {weekdayLabels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1" role="grid" aria-label={monthLabel}>
        {cells.map((day, index) =>
          day ? (
            <button
              key={day.toISOString()}
              type="button"
              role="gridcell"
              aria-selected={draft ? sameDay(day, draft) : false}
              onClick={() => setDraft(day)}
              className={cn(
                'inline-flex size-9 items-center justify-center rounded-md text-sm',
                'hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
                draft && sameDay(day, draft)
                  ? 'bg-primary text-on-primary hover:bg-primary-hover'
                  : 'text-text',
              )}
            >
              {day.getDate()}
            </button>
          ) : (
            <span key={`empty-${index}`} className="size-9" />
          ),
        )}
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <Button
          variant="ghost"
          onClick={() => {
            setDraft(null);
            onChange(null);
          }}
        >
          Clear
        </Button>
        <Button onClick={() => onChange(draft)} disabled={!draft}>
          Apply
        </Button>
      </div>
    </div>
  );
}
