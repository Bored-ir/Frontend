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

export type DatePickerProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
  locale?: string;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  labels?: { previous: string; next: string; clear: string; apply: string };
  className?: string;
  surface?: UiSurface;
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
const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const dayKey = (date: Date) => [date.getFullYear(), date.getMonth(), date.getDate()].join('-');

/** Local date-only Gregorian calendar. External commits discard the uncommitted draft. */
export function DatePicker(props: DatePickerProps) {
  return <DatePickerDraft key={props.value ? dayKey(props.value) : 'empty'} {...props} />;
}

function DatePickerDraft({
  value,
  onChange,
  locale = 'en',
  weekStartsOn = 0,
  labels = defaultLabels,
  className,
  surface = 'solid',
  disabled = false,
  applyDisabled = false,
  children,
}: DatePickerProps) {
  const [month, setMonth] = useState(() => monthStart(value ?? new Date()));
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(value ?? new Date());
  const gridRef = useRef<HTMLTableElement>(null);
  const focusDay = useRef(false);
  const titleId = useId();
  const fullDate = new Intl.DateTimeFormat(locale, { calendar: 'gregory', dateStyle: 'full' });
  const number = new Intl.NumberFormat(locale);
  const monthLabel = new Intl.DateTimeFormat(locale, {
    calendar: 'gregory',
    month: 'long',
    year: 'numeric',
  }).format(month);
  const offset = (month.getDay() - weekStartsOn + 7) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) =>
    i >= offset && i < offset + count
      ? new Date(month.getFullYear(), month.getMonth(), i - offset + 1)
      : null,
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
    if (delta !== undefined)
      next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + delta);
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      const targetMonth = new Date(
        day.getFullYear(),
        day.getMonth() + (event.key === 'PageUp' ? -1 : 1),
        1,
      );
      next = new Date(
        targetMonth.getFullYear(),
        targetMonth.getMonth(),
        Math.min(
          day.getDate(),
          new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate(),
        ),
      );
    }
    if (!next) return;
    event.preventDefault();
    focusDay.current = true;
    setFocused(next);
    setMonth(monthStart(next));
  }
  function changeMonth(delta: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(next);
    setFocused(next);
  }
  return (
    <div
      className={cn(
        'w-72 max-w-full rounded-xl p-3 text-text',
        surface === 'glass' ? glassPanelStrongClass : 'border border-border bg-surface shadow-sm',
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          surface={surface}
          disabled={disabled}
          size="icon"
          aria-label={labels.previous}
          onClick={() => changeMonth(-1)}
        >
          <ChevronLeftIcon className="size-4 rtl:rotate-180" />
        </Button>
        <p id={titleId} aria-live="polite" className="text-sm font-semibold">
          {monthLabel}
        </p>
        <Button
          variant="ghost"
          surface={surface}
          disabled={disabled}
          size="icon"
          aria-label={labels.next}
          onClick={() => changeMonth(1)}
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
                >
                  {day ? (
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={fullDate.format(day)}
                      aria-current={dayKey(day) === dayKey(new Date()) ? 'date' : undefined}
                      tabIndex={dayKey(day) === dayKey(focused) ? 0 : -1}
                      onFocus={() => setFocused(day)}
                      onKeyDown={(event) => navigate(event, day)}
                      onClick={() => setDraft(day)}
                      className={cn(
                        'h-9 w-full rounded-md text-sm hover:bg-surface-2',
                        draft &&
                          dayKey(day) === dayKey(draft) &&
                          'bg-primary text-on-primary hover:bg-primary-hover',
                      )}
                    >
                      {number.format(day.getDate())}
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
      <div className="mt-3 flex justify-end gap-2">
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
        <Button onClick={() => onChange(draft)} disabled={disabled || applyDisabled || !draft}>
          {labels.apply}
        </Button>
      </div>
    </div>
  );
}
