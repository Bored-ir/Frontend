import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../lib/cn';
import { glassPanelStrongClass, type UiSurface } from '../glass';
import { Button } from '../primitives/Button';
import { ChevronLeftIcon, ChevronRightIcon } from '../primitives/icons';
import {
  addDays,
  calendarDay,
  monthEnd,
  monthStart,
  moveMonth,
  startOfDay,
  type DatePickerCalendar,
} from './date-picker-calendar';

export type DatePickerProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
  calendar?: DatePickerCalendar;
  referenceDate?: Date;
  locale?: string;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Inclusive local date-only bounds. A 14-day window ends 13 days after its start. */
  minDate?: Date;
  maxDate?: Date;
  surface?: UiSurface;
  dir?: 'ltr' | 'rtl';
  labels?: Partial<{ previous: string; next: string; clear: string; apply: string }>;
  className?: string;
  disabled?: boolean;
  applyDisabled?: boolean;
  children?: ReactNode;
};
const defaultLabels = {
  previous: 'Previous month',
  next: 'Next month',
  clear: 'Clear',
  apply: 'Apply',
};
const persianLabels = {
  previous: 'ماه قبل',
  next: 'ماه بعد',
  clear: 'پاک کردن',
  apply: 'انتخاب',
};
const dayKey = (date: Date) => startOfDay(date).getTime();

/** Local date-only calendar. External date, calendar or bound changes discard the draft. */
export function DatePicker(props: DatePickerProps) {
  const key = [
    props.value ? dayKey(props.value) : 'empty',
    props.calendar,
    props.referenceDate ? dayKey(props.referenceDate) : '',
    props.minDate ? dayKey(props.minDate) : '',
    props.maxDate ? dayKey(props.maxDate) : '',
  ].join(':');
  return <DatePickerDraft key={key} {...props} />;
}

function DatePickerDraft({
  value,
  onChange,
  calendar = 'gregory',
  referenceDate,
  locale = calendar === 'persian' ? 'fa-IR' : 'en',
  weekStartsOn = calendar === 'persian' ? 6 : 0,
  minDate,
  maxDate,
  surface = 'solid',
  dir = calendar === 'persian' ? 'rtl' : undefined,
  labels: labelOverrides,
  className,
  disabled = false,
  applyDisabled = false,
  children,
}: DatePickerProps) {
  const labels = { ...(calendar === 'persian' ? persianLabels : defaultLabels), ...labelOverrides };
  const lowerBound = minDate ? dayKey(minDate) : -Infinity;
  const upperBound = maxDate ? dayKey(maxDate) : Infinity;
  const hasDates = lowerBound <= upperBound;
  const isSelectable = (date: Date) => dayKey(date) >= lowerBound && dayKey(date) <= upperBound;
  const constrain = (date: Date) =>
    hasDates
      ? new Date(Math.min(upperBound, Math.max(lowerBound, dayKey(date))))
      : startOfDay(date);
  const initialDate = constrain(
    value && !Number.isNaN(value.getTime()) ? value : (referenceDate ?? new Date()),
  );
  const [month, setMonth] = useState(() => monthStart(initialDate, calendar));
  const [draft, setDraft] = useState(() =>
    value && isSelectable(value) ? startOfDay(value) : null,
  );
  const [focused, setFocused] = useState(initialDate);
  const gridRef = useRef<HTMLTableElement>(null);
  const focusDay = useRef(false);
  const titleId = useId();
  const fullDate = new Intl.DateTimeFormat(locale, { calendar, dateStyle: 'full' });
  const number = new Intl.NumberFormat(locale);
  const monthLabel = new Intl.DateTimeFormat(locale, {
    calendar,
    month: 'long',
    year: 'numeric',
  }).format(month);
  const offset = (month.getDay() - weekStartsOn + 7) % 7;
  const count = calendarDay(monthEnd(month, calendar), calendar);
  const hasSelectableDays = (date: Date) =>
    hasDates && monthEnd(date, calendar).getTime() >= lowerBound && dayKey(date) <= upperBound;
  const previousMonth = moveMonth(month, -1, calendar);
  const nextMonth = moveMonth(month, 1, calendar);
  const today = dayKey(new Date());
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) =>
    i >= offset && i < offset + count ? addDays(month, i - offset) : null,
  );
  useLayoutEffect(() => {
    if (!focusDay.current) return;
    gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    focusDay.current = false;
  }, [focused]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, day: Date) {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    let delta: number | undefined;
    if (event.key === 'ArrowRight') delta = rtl ? -1 : 1;
    if (event.key === 'ArrowLeft') delta = rtl ? 1 : -1;
    if (event.key === 'ArrowDown') delta = 7;
    if (event.key === 'ArrowUp') delta = -7;
    if (event.key === 'Home') delta = -((day.getDay() - weekStartsOn + 7) % 7);
    if (event.key === 'End') delta = 6 - ((day.getDay() - weekStartsOn + 7) % 7);
    let next: Date | undefined;
    if (delta !== undefined) next = addDays(day, delta);
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      next = moveMonth(day, event.key === 'PageUp' ? -1 : 1, calendar);
    }
    if (!next) return;
    event.preventDefault();
    if (!hasDates) return;
    next = constrain(next);
    focusDay.current = true;
    setFocused(next);
    setMonth(monthStart(next, calendar));
  }
  function changeMonth(next: Date) {
    if (!hasSelectableDays(next)) return;
    setMonth(next);
    setFocused(constrain(next));
  }
  return (
    <div
      lang={locale}
      dir={dir}
      className={cn(
        'w-72 max-w-full rounded-glass p-3 text-text',
        surface === 'glass' ? glassPanelStrongClass : 'border border-border bg-surface shadow-sm',
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          surface={surface}
          size="icon"
          aria-label={labels.previous}
          disabled={disabled || !hasSelectableDays(previousMonth)}
          onClick={() => changeMonth(previousMonth)}
        >
          <ChevronLeftIcon className="size-4 rtl:rotate-180" />
        </Button>
        <p id={titleId} aria-live="polite" className="text-sm font-semibold">
          {monthLabel}
        </p>
        <Button
          variant="ghost"
          surface={surface}
          size="icon"
          aria-label={labels.next}
          disabled={disabled || !hasSelectableDays(nextMonth)}
          onClick={() => changeMonth(nextMonth)}
        >
          <ChevronRightIcon className="size-4 rtl:rotate-180" />
        </Button>
      </div>
      <table
        ref={gridRef}
        role="grid"
        aria-labelledby={titleId}
        className="w-full table-fixed border-separate border-spacing-1 text-center"
      >
        <thead>
          <tr>
            {Array.from({ length: 7 }, (_, i) => {
              const day = new Date(2026, 10, 1 + ((weekStartsOn + i) % 7));
              return (
                <th
                  key={i}
                  scope="col"
                  className="text-xs font-medium text-text-muted"
                  aria-label={new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(day)}
                >
                  {new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(day)}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, row) => (
            <tr key={row}>
              {cells.slice(row * 7, row * 7 + 7).map((day, column) => (
                <td
                  key={column}
                  role="gridcell"
                  aria-selected={day ? !!draft && dayKey(day) === dayKey(draft) : undefined}
                  aria-disabled={day ? disabled || !isSelectable(day) : undefined}
                >
                  {day ? (
                    <button
                      type="button"
                      aria-label={fullDate.format(day)}
                      aria-current={dayKey(day) === today ? 'date' : undefined}
                      disabled={disabled || !isSelectable(day)}
                      tabIndex={
                        !disabled && isSelectable(day) && dayKey(day) === dayKey(focused) ? 0 : -1
                      }
                      onFocus={() => setFocused(day)}
                      onKeyDown={(event) => navigate(event, day)}
                      onClick={() => setDraft(day)}
                      className={cn(
                        'h-9 w-full rounded-control border text-sm transition-colors',
                        'focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-40',
                        dayKey(day) === today
                          ? 'border-primary font-semibold'
                          : 'border-transparent',
                        draft && dayKey(day) === dayKey(draft)
                          ? 'bg-primary text-on-primary enabled:hover:bg-primary-hover'
                          : surface === 'glass'
                            ? 'enabled:hover:bg-glass-field'
                            : 'enabled:hover:bg-surface-2',
                      )}
                    >
                      {number.format(calendarDay(day, calendar))}
                    </button>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {children && (
        <fieldset disabled={disabled} className="mt-3 min-w-0 border-t border-border pt-3">
          {children}
        </fieldset>
      )}
      <div
        className={cn(
          'mt-3 flex justify-end gap-2',
          !children && 'border-t pt-3',
          !children && (surface === 'glass' ? 'border-glass-border' : 'border-border'),
        )}
      >
        <Button
          variant="ghost"
          surface={surface}
          disabled={disabled}
          onClick={() => {
            setDraft(null);
            onChange(null);
          }}
        >
          {labels.clear}
        </Button>
        <Button
          onClick={() => {
            if (draft && isSelectable(draft)) onChange(draft);
          }}
          disabled={disabled || applyDisabled || !draft || !isSelectable(draft)}
        >
          {labels.apply}
        </Button>
      </div>
    </div>
  );
}
