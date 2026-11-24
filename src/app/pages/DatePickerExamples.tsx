import { useState } from 'react';

import { cn } from '../../shared/lib/cn';
import { glassPanelClass, type UiSurface } from '../../shared/ui/glass';
import { DatePicker } from '../../shared/ui/overlays/DatePicker';
import { DatePickerPopover } from '../../shared/ui/overlays/DatePickerPopover';
import { PersianDatePicker } from '../../shared/ui/overlays/PersianDatePicker';
import { PersianDatePickerPopover } from '../../shared/ui/overlays/PersianDatePickerPopover';
import { Button } from '../../shared/ui/primitives/Button';
import { CalendarIcon } from '../../shared/ui/primitives/icons';

const fortnightStart = new Date(2026, 10, 23);
const fortnightEnd = new Date(2026, 11, 6);
const sprintStart = new Date(2026, 2, 18);
const sprintEnd = new Date(2026, 3, 3);
const gregorianDate = new Intl.DateTimeFormat('en', { calendar: 'gregory', dateStyle: 'medium' });
const persianDate = new Intl.DateTimeFormat('fa-IR', { calendar: 'persian', dateStyle: 'long' });

/** Fixed synthetic sprint windows keep the gallery independent of today's date. */
export function DatePickerExamples({ surface = 'solid' }: { surface?: UiSurface }) {
  const [fortnightDate, setFortnightDate] = useState<Date | null>(fortnightStart);
  const [sprintDate, setSprintDate] = useState<Date | null>(sprintStart);

  return (
    <section
      data-date-picker-examples
      aria-label="Sprint date pickers"
      className={cn(
        'min-w-0 space-y-5 rounded-card p-4 sm:p-6',
        surface === 'glass' ? glassPanelClass : 'border border-border bg-surface shadow-sm',
      )}
    >
      <header className="space-y-1">
        <h2 className="text-lg font-semibold text-text">11. Sprint date pickers</h2>
        <p className="text-sm text-text-muted">
          Choose a day inside the example sprint. Dates outside its inclusive boundaries are
          disabled.
        </p>
      </header>
      <div className="grid min-w-0 gap-6 md:grid-cols-2">
        <div className="min-w-0 space-y-3" role="group" aria-label="14-day Gregorian sprint">
          <h3 className="font-semibold text-text">14-day Gregorian sprint</h3>
          <p className="text-sm text-text-muted">
            {gregorianDate.formatRange(fortnightStart, fortnightEnd)} · 14 days
          </p>
          <DatePicker
            surface={surface}
            value={fortnightDate}
            onChange={setFortnightDate}
            minDate={fortnightStart}
            maxDate={fortnightEnd}
          />
          <DatePickerPopover
            surface={surface}
            value={fortnightDate}
            onChange={setFortnightDate}
            minDate={fortnightStart}
            maxDate={fortnightEnd}
            label="14-day sprint date"
            trigger={
              <Button
                variant="outline"
                surface={surface}
                leadingIcon={<CalendarIcon className="size-4" />}
              >
                Open 14-day picker
              </Button>
            }
          />
          <p role="status" className="text-sm text-text-muted">
            {fortnightDate
              ? `Selected: ${gregorianDate.format(fortnightDate)}`
              : 'No date selected'}
          </p>
        </div>
        <div
          className="min-w-0 space-y-3"
          role="group"
          aria-label="Persian sprint"
          lang="fa-IR"
          dir="rtl"
        >
          <h3 className="font-semibold text-text">تقویم هجری شمسی · بازهٔ اسپرینت</h3>
          <p className="text-sm text-text-muted">
            {persianDate.formatRange(sprintStart, sprintEnd)}
          </p>
          <PersianDatePicker
            surface={surface}
            value={sprintDate}
            onChange={setSprintDate}
            minDate={sprintStart}
            maxDate={sprintEnd}
          />
          <PersianDatePickerPopover
            surface={surface}
            value={sprintDate}
            onChange={setSprintDate}
            minDate={sprintStart}
            maxDate={sprintEnd}
            label="تاریخ اسپرینت شمسی"
            trigger={
              <Button
                variant="outline"
                surface={surface}
                leadingIcon={<CalendarIcon className="size-4" />}
              >
                انتخاب تاریخ اسپرینت
              </Button>
            }
          />
          <p role="status" className="text-sm text-text-muted">
            {sprintDate
              ? `تاریخ انتخاب‌شده: ${persianDate.format(sprintDate)}`
              : 'تاریخی انتخاب نشده است'}
          </p>
        </div>
      </div>
    </section>
  );
}
