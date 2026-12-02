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
  fullWidth = false,
}: {
  value: string;
  label: string;
  language: Language;
  onChange: (date: string) => void;
  min?: string;
  max?: string;
  referenceDate?: string;
  disabled?: boolean;
  fullWidth?: boolean;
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
      className={fullWidth ? 'w-full min-w-0' : 'min-w-0'}
      trigger={
        <Button
          variant="outline"
          surface="glass"
          disabled={disabled ?? false}
          aria-label={`${label} · ${shown}`}
          leadingIcon={<CalendarIcon />}
          className={
            fullWidth ? 'min-h-11 w-full min-w-0 justify-start' : 'min-h-11 min-w-0 flex-wrap'
          }
        >
          <span>{label}</span>
          <bdi>{shown}</bdi>
        </Button>
      }
    />
  );
}
