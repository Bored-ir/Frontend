import { useCallback, useId, useState } from 'react';
import { DatePickerPopover } from '../../../shared/ui/overlays/DatePickerPopover';
import { TextInput } from '../../../shared/ui/primitives/Input';
import { Button } from '../../../shared/ui/primitives/Button';
import { CalendarIcon } from '../../../shared/ui/primitives/icons';
import type { UiSurface } from '../../../shared/ui/glass';
import { dueDateFromPicker, dueDateParts, validDueTime } from '../lib/task-due-date';

export function TaskDueDateField({
  value,
  readOnly = false,
  locale,
  onChange,
  surface = 'glass',
  triggerClassName,
}: {
  value: string | null;
  readOnly?: boolean;
  locale: 'en' | 'fa';
  onChange: (value: string | null) => void | Promise<void>;
  surface?: UiSurface;
  triggerClassName?: string;
}) {
  const fa = locale === 'fa';
  const valueId = useId();
  const parts = dueDateParts(value);
  const [time, setTime] = useState(parts.time);
  const onOpenChange = useCallback(
    (open: boolean) => {
      if (open) setTime(dueDateParts(value).time);
    },
    [value, setTime],
  );
  const dateLabel = parts.date
    ? new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', {
        calendar: 'gregory',
        dateStyle: 'medium',
      }).format(parts.date)
    : fa
      ? 'انتخاب تاریخ و زمان'
      : 'Choose date and time';
  return (
    <DatePickerPopover
      className="task-due-date-picker"
      label={fa ? 'انتخاب تاریخ و زمان مهلت' : 'Choose due date and time'}
      value={parts.date}
      disabled={readOnly}
      applyDisabled={!validDueTime(time)}
      locale={fa ? 'fa-IR' : 'en-US'}
      weekStartsOn={fa ? 6 : 0}
      surface={surface}
      onOpenChange={onOpenChange}
      {...(fa
        ? { labels: { previous: 'ماه قبل', next: 'ماه بعد', clear: 'پاک کردن', apply: 'ذخیره' } }
        : {})}
      onChange={async (date) => {
        const next = date ? dueDateFromPicker(value, date, time) : null;
        if (next !== value) await onChange(next);
      }}
      trigger={
        <Button
          variant="outline"
          surface={surface}
          className={triggerClassName}
          disabled={readOnly}
          aria-label={fa ? 'تاریخ و زمان مهلت' : 'Due date-time'}
          aria-describedby={valueId}
        >
          <CalendarIcon />
          <span id={valueId}>
            {dateLabel}
            {parts.date && (
              <>
                {' '}
                · <bdi>{parts.time}</bdi>
              </>
            )}
          </span>
        </Button>
      }
    >
      <TextInput
        type="time"
        step="60"
        required
        dir="ltr"
        surface={surface}
        label={fa ? 'زمان مهلت' : 'Due time'}
        value={time}
        onChange={(event) => setTime(event.target.value)}
      />
      <p className="mt-2 text-xs text-text-muted">
        {fa ? 'منطقهٔ زمانی' : 'Time zone'}:{' '}
        <bdi>
          {parts.offset
            ? `UTC${parts.offset === 'Z' ? '' : parts.offset}`
            : Intl.DateTimeFormat().resolvedOptions().timeZone}
        </bdi>
      </p>
    </DatePickerPopover>
  );
}
