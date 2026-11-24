import { useState } from 'react';
import { z } from 'zod/mini';
import { TextInput } from '../../../shared/ui/primitives/Input';

export function TaskDueDateField({
  value,
  readOnly,
  locale,
  onChange,
}: {
  value: string | null;
  readOnly: boolean;
  locale: 'en' | 'fa';
  onChange: (value: string | null) => void;
}) {
  const [draft, setDraft] = useState(value ?? '');
  const [error, setError] = useState('');
  return (
    <TextInput
      dir="ltr"
      label={locale === 'fa' ? 'تاریخ و زمان مهلت' : 'Due date-time'}
      value={draft}
      readOnly={readOnly}
      surface="glass"
      placeholder="2026-11-12T15:30:00+03:30"
      {...(error ? { error } : {})}
      onChange={(event) => {
        setDraft(event.target.value);
        setError('');
      }}
      onBlur={() => {
        if (readOnly || draft === (value ?? '')) return;
        if (draft && !z.iso.datetime({ offset: true }).safeParse(draft).success) {
          setError(
            locale === 'fa'
              ? 'تاریخ و زمان با منطقهٔ زمانی لازم است.'
              : 'Include date, time and Z or a timezone offset.',
          );
          return;
        }
        setError('');
        onChange(draft || null);
      }}
    />
  );
}
