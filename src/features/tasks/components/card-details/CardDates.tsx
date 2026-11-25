import { useState } from 'react';
import { z } from 'zod/mini';
import { DatePickerPopover } from '../../../../shared/ui/overlays/DatePickerPopover';
import { Button } from '../../../../shared/ui/primitives/Button';
import { TextInput } from '../../../../shared/ui/primitives/Input';
import { CalendarIcon } from '../../../../shared/ui/primitives/icons';
import { formatTaskDate } from '../../lib/task-form';

function toDateOnly(value: string | null): Date | null {
  if (!value) return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function formatDateOnly(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function combineDue(date: Date | null, time: string, previous: string | null): string | null {
  if (!date) return null;
  const dateOnly = formatDateOnly(date);
  if (!dateOnly) return null;
  const safeTime = /^\d{2}:\d{2}$/.test(time) ? time : '12:00';
  const offset = previous?.match(/([+-]\d{2}:\d{2}|Z)$/)?.[1] ?? '+03:30';
  const iso = `${dateOnly}T${safeTime}:00${offset === 'Z' ? 'Z' : offset}`;
  return z.iso.datetime({ offset: true }).safeParse(iso).success ? iso : null;
}

function dueTime(value: string | null): string {
  if (!value) return '12:00';
  const match = value.match(/T(\d{2}:\d{2})/);
  return match?.[1] ?? '12:00';
}

export function CardDates({
  startDate,
  dueDate,
  completed,
  locale,
  readOnly,
  onChange,
  defaultOpen = false,
  allowStartDate = true,
}: {
  startDate: string | null;
  dueDate: string | null;
  completed: boolean;
  locale: 'en' | 'fa';
  readOnly?: boolean;
  onChange: (changes: { startDate?: string | null; dueDate?: string | null }) => void;
  defaultOpen?: boolean;
  allowStartDate?: boolean;
}) {
  const fa = locale === 'fa';
  const [editing, setEditing] = useState(defaultOpen);
  const [draftStart, setDraftStart] = useState<Date | null>(() => toDateOnly(startDate));
  const [draftDue, setDraftDue] = useState<Date | null>(() => toDateOnly(dueDate));
  const [draftTime, setDraftTime] = useState(() => dueTime(dueDate));
  const [error, setError] = useState('');
  const [nowMs] = useState(() => Date.now());
  const dueTimeMs = dueDate ? new Date(dueDate).getTime() : Number.NaN;
  const overdue =
    !completed && Boolean(dueDate) && !Number.isNaN(dueTimeMs) && dueTimeMs < nowMs;
  const state = completed ? 'complete' : overdue ? 'overdue' : 'default';

  function openEditor() {
    setDraftStart(toDateOnly(startDate));
    setDraftDue(toDateOnly(dueDate));
    setDraftTime(dueTime(dueDate));
    setError('');
    setEditing(true);
  }

  function save() {
    if (
      allowStartDate &&
      draftStart &&
      draftDue &&
      draftStart.getTime() > draftDue.getTime()
    ) {
      setError(fa ? 'تاریخ شروع نمی‌تواند بعد از مهلت باشد.' : 'Start date cannot be after due date.');
      return;
    }
    const nextDue = combineDue(draftDue, draftTime, dueDate);
    if (draftDue && !nextDue) {
      setError(fa ? 'زمان مهلت نامعتبر است.' : 'Due time is invalid.');
      return;
    }
    setError('');
    onChange({
      ...(allowStartDate ? { startDate: formatDateOnly(draftStart) } : {}),
      dueDate: nextDue,
    });
    setEditing(false);
  }

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'تاریخ‌ها' : 'Dates'}</span>
      <div className="flex flex-wrap items-center gap-2">
        {((allowStartDate && startDate) || dueDate) && (
          <span className="card-date-badge" data-state={state}>
            <CalendarIcon className="size-3.5" />
            {allowStartDate && startDate ? `${startDate} → ` : ''}
            {dueDate
              ? formatTaskDate(dueDate, fa ? 'fa-IR' : 'en-US')
              : fa
                ? 'بدون مهلت'
                : 'No due date'}
            {completed ? (fa ? ' · تکمیل' : ' · Done') : overdue ? (fa ? ' · دیرکرد' : ' · Overdue') : ''}
          </span>
        )}
        {!readOnly && !editing && (
          <Button variant="outline" size="sm" onClick={openEditor}>
            {(allowStartDate && startDate) || dueDate
              ? fa
                ? 'ویرایش تاریخ'
                : 'Edit dates'
              : fa
                ? 'افزودن تاریخ'
                : 'Add dates'}
          </Button>
        )}
      </div>
      {editing && !readOnly ? (
        <div className="card-dates-inline" role="group" aria-label={fa ? 'ویرایش تاریخ‌ها' : 'Edit dates'}>
          {allowStartDate ? (
            <div className="space-y-2">
              <p className="m-0 text-sm font-semibold text-text">{fa ? 'تاریخ شروع' : 'Start date'}</p>
              <DatePickerPopover
                value={draftStart}
                onChange={setDraftStart}
                locale={fa ? 'fa-IR' : 'en-US'}
                {...(fa ? { calendar: 'persian' as const } : {})}
                trigger={
                  <Button variant="outline" size="sm">
                    {draftStart
                      ? draftStart.toLocaleDateString(fa ? 'fa-IR' : 'en-US')
                      : fa
                        ? 'انتخاب'
                        : 'Pick start'}
                  </Button>
                }
              />
              <Button size="sm" variant="ghost" onClick={() => setDraftStart(null)}>
                {fa ? 'حذف شروع' : 'Remove start'}
              </Button>
            </div>
          ) : null}
          <div className="space-y-2">
            <p className="m-0 text-sm font-semibold text-text">{fa ? 'مهلت' : 'Due date'}</p>
            <DatePickerPopover
              value={draftDue}
              onChange={setDraftDue}
              locale={fa ? 'fa-IR' : 'en-US'}
              {...(fa ? { calendar: 'persian' as const } : {})}
              trigger={
                <Button variant="outline" size="sm">
                  {draftDue
                    ? draftDue.toLocaleDateString(fa ? 'fa-IR' : 'en-US')
                    : fa
                      ? 'انتخاب'
                      : 'Pick due'}
                </Button>
              }
            />
            <TextInput
              dir="ltr"
              label={fa ? 'زمان مهلت' : 'Due time'}
              type="time"
              value={draftTime}
              onChange={(event) => setDraftTime(event.target.value)}
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDraftDue(null);
                setDraftTime('12:00');
              }}
            >
              {fa ? 'حذف مهلت' : 'Remove due date'}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="m-0 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={save}>
              {fa ? 'ذخیره' : 'Save'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
