import { formatDateOnly, type Language } from '../../config/locale';
import { Button } from '../primitives/Button';
import { CalendarIcon } from '../primitives/icons';
import { DatePickerPopover } from './DatePickerPopover';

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
}: {
  value: string;
  label: string;
  language: Language;
  onChange: (date: string) => void;
  min?: string;
  max?: string;
  referenceDate?: string;
  disabled?: boolean;
}) {
  const shown = value ? formatDateOnly(value, language) : '—';
  return (
    <DatePickerPopover
      value={value ? localDate(value) : null}
      label={label}
      calendar={language === 'fa' ? 'persian' : 'gregory'}
      locale={language === 'fa' ? 'fa-IR' : 'en'}
      disabled={disabled ?? false}
      {...(referenceDate ? { referenceDate: localDate(referenceDate) } : {})}
      {...(min ? { minDate: localDate(min) } : {})}
      {...(max ? { maxDate: localDate(max) } : {})}
      onChange={(date) => onChange(date ? dateValue(date) : '')}
      className="min-w-0"
      trigger={
        <Button
          variant="outline"
          surface="glass"
          disabled={disabled ?? false}
          aria-label={`${label} · ${shown}`}
          leadingIcon={<CalendarIcon />}
          className="min-h-11 min-w-0 flex-wrap"
        >
          <span>{label}</span>
          <bdi>{shown}</bdi>
        </Button>
      }
    />
  );
}
