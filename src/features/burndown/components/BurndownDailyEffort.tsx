import { useState, type FormEvent } from 'react';

import { glassPanelClass } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import type { BurndownCopy } from '../lib/translations';
import type { DailyEffortForm } from '../types/burndown';

type Props = {
  copy: BurndownCopy;
  language: 'en' | 'fa';
  form: DailyEffortForm;
  minDate: string;
  maxDate: string;
  canEdit: boolean;
  canSubmit: boolean;
  hasExistingRecord: boolean;
  onDateChange: (date: string) => void;
  onFormChange: <K extends keyof DailyEffortForm>(key: K, value: DailyEffortForm[K]) => void;
  onSave: () => 'saved' | 'values' | 'description';
};

export function BurndownDailyEffort({
  copy,
  language,
  form,
  minDate,
  maxDate,
  canEdit,
  canSubmit,
  hasExistingRecord,
  onDateChange,
  onFormChange,
  onSave,
}: Props) {
  const [error, setError] = useState<'values' | 'description' | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = onSave();
    setError(result === 'saved' ? null : result);
  }

  return (
    <section className={`${glassPanelClass} burndown-daily-effort min-w-0 rounded-card p-4 sm:p-5`}>
      <h2 className="mb-3 text-sm font-semibold text-text">{copy.dailyEffort}</h2>
      <form className="burndown-daily-effort__form" onSubmit={submit}>
        <TextInput
          label={copy.cycleDay}
          type="date"
          value={form.date}
          min={minDate}
          max={maxDate}
          surface="glass"
          containerClassName="max-w-none"
          onChange={(event) => onDateChange(event.target.value)}
        />
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <div className="burndown-point-field" dir={language === 'fa' ? 'rtl' : 'ltr'}>
            <TextInput
              label={copy.actualPoints}
              id="burndown-done-points"
              aria-describedby="burndown-done-unit"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.actualPoints}
              disabled={!canEdit}
              surface="glass"
              containerClassName="max-w-none"
              className="burndown-point-input"
              onChange={(event) => onFormChange('actualPoints', event.target.value)}
            />
            <span id="burndown-done-unit" className="burndown-point-unit">
              {copy.storyPointUnit}
            </span>
          </div>
          <div className="burndown-point-field" dir={language === 'fa' ? 'rtl' : 'ltr'}>
            <TextInput
              label={copy.estimatedPoints}
              id="burndown-estimated-points"
              aria-describedby="burndown-estimated-unit"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.estimatedPoints}
              disabled={!canEdit}
              surface="glass"
              containerClassName="max-w-none"
              className="burndown-point-input"
              onChange={(event) => onFormChange('estimatedPoints', event.target.value)}
            />
            <span id="burndown-estimated-unit" className="burndown-point-unit">
              {copy.storyPointUnit}
            </span>
          </div>
        </div>
        <Textarea
          label={copy.description}
          placeholder={copy.descriptionPlaceholder}
          rows={3}
          value={form.description}
          disabled={!canEdit}
          surface="glass"
          containerClassName="max-w-none"
          className="burndown-daily-effort__description"
          onChange={(event) => onFormChange('description', event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-xs text-danger-foreground">
            {error === 'values' ? copy.validation : copy.requiredDescription}
          </p>
        ) : null}
        <Button type="submit" size="sm" className="w-full" disabled={!canEdit || !canSubmit}>
          {hasExistingRecord ? copy.updateDailyLog : copy.recordDailyLog}
        </Button>
        {!canEdit ? (
          <p className="text-xs text-text-muted" role="note">
            {copy.view}
          </p>
        ) : null}
      </form>
    </section>
  );
}
