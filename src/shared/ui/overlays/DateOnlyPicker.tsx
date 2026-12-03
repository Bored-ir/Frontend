import { formatDateOnly, type Language } from '../../config/locale';
import { Button } from '../primitives/Button';
import { CalendarIcon } from '../primitives/icons';
import { DatePickerPopover } from './DatePickerPopover';

const englishFieldDate = new Intl.DateTimeFormat('en-US', {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
});

function localDate(value: string) {
  return new Date(`${value}T12:00:00`);
}

function dateValue(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function DateOnlyPicker({
  value,
  label,
  language,
  onChange,
  min,
  max,
  referenceDate,
  disabled,
  labelAbove = false,
}: {
  value: string;
  label: string;
  language: Language;
  onChange: (date: string) => void;
  min?: string;
  max?: string;
  referenceDate?: string;
  disabled?: boolean;
  labelAbove?: boolean;
}) {
  const selected = value ? localDate(value) : null;
  const shown = !selected
    ? '—'
    : labelAbove && language === 'en'
      ? englishFieldDate.format(selected)
      : formatDateOnly(value, language);
  const picker = (
    <DatePickerPopover
      value={selected}
      label={label}
      calendar={language === 'fa' ? 'persian' : 'gregory'}
      locale={language === 'fa' ? 'fa-IR' : 'en'}
      disabled={disabled ?? false}
      {...(referenceDate ? { referenceDate: localDate(referenceDate) } : {})}
      {...(min ? { minDate: localDate(min) } : {})}
      {...(max ? { maxDate: localDate(max) } : {})}
      onChange={(date) => onChange(date ? dateValue(date) : '')}
      className={labelAbove ? 'w-full min-w-0' : 'min-w-0'}
      trigger={
        <Button
          variant="outline"
          surface="glass"
          disabled={disabled ?? false}
          aria-label={`${label} · ${shown}`}
          leadingIcon={labelAbove ? undefined : <CalendarIcon />}
          className={labelAbove ? 'min-h-11 w-full min-w-0' : 'min-h-11 min-w-0 flex-wrap'}
        >
          {labelAbove ? (
            <span className="flex w-full min-w-0 items-center justify-between gap-2">
              <bdi>{shown}</bdi>
              <CalendarIcon className="size-4 shrink-0" />
            </span>
          ) : (
            <>
              <span>{label}</span>
              <bdi>{shown}</bdi>
            </>
          )}
        </Button>
      }
    />
  );
  return labelAbove ? (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {picker}
    </div>
  ) : (
    picker
  );
}
