import { tr, type Language } from '../../shared/config/locale';
import { DateOnlyPicker } from '../../shared/ui/overlays/DateOnlyPicker';
import { Button } from '../../shared/ui/primitives/Button';
import { TextInput, SelectField } from '../../shared/ui/primitives/Input';
import { actions, emptyFilters, type Filters } from './activity-filters';
export function ActivityFilters({
  locale,
  value,
  onChange,
  invalid,
}: {
  locale: Language;
  value: Filters;
  onChange: (filters: Filters) => void;
  invalid: boolean;
}) {
  return (
    <fieldset className="mb-5 grid min-w-0 grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <legend className="sr-only">{tr(locale, 'Filter activity', 'فیلتر فعالیت‌ها')}</legend>
      <TextInput
        surface="glass"
        label={tr(locale, 'Actor name', 'نام انجام‌دهنده')}
        value={value.actor}
        onChange={(event) => onChange({ ...value, actor: event.target.value })}
      />
      <SelectField
        surface="glass"
        label={tr(locale, 'Event type', 'نوع رویداد')}
        value={value.action}
        options={actions.map(([key, en, fa]) => ({ value: key, label: tr(locale, en, fa) }))}
        onValueChange={(action) => onChange({ ...value, action })}
      />
      <DateOnlyPicker
        labelAbove
        language={locale}
        label={tr(locale, 'From date', 'از تاریخ')}
        value={value.from}
        referenceDate={value.to}
        onChange={(from) => onChange({ ...value, from })}
      />
      <DateOnlyPicker
        labelAbove
        language={locale}
        label={tr(locale, 'To date', 'تا تاریخ')}
        value={value.to}
        referenceDate={value.from}
        onChange={(to) => onChange({ ...value, to })}
      />
      <Button
        variant="outline"
        size="sm"
        surface="glass"
        disabled={!Object.values(value).some(Boolean)}
        onClick={() => onChange(emptyFilters)}
      >
        {tr(locale, 'Clear filters', 'پاک کردن فیلترها')}
      </Button>
      {invalid && (
        <p className="text-danger-foreground sm:col-span-2" role="alert">
          {tr(
            locale,
            'End date must be on or after start date.',
            'تاریخ پایان نباید پیش از تاریخ آغاز باشد.',
          )}
        </p>
      )}
    </fieldset>
  );
}
