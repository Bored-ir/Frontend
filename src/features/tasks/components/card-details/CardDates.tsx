import { useId, useRef, useState } from 'react';
import { z } from 'zod/mini';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { DatePicker } from '../../../../shared/ui/overlays/DatePicker';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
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
  dueDate,
  completed,
  locale,
  readOnly,
  pending = false,
  onChange,
  defaultOpen = false,
}: {
  dueDate: string | null;
  completed: boolean;
  locale: 'en' | 'fa';
  readOnly?: boolean;
  pending?: boolean;
  onChange: (dueDate: string | null) => void | Promise<void>;
  defaultOpen?: boolean;
}) {
  const fa = locale === 'fa';
  const [open, setOpen] = useState(defaultOpen);
  const [draftDue, setDraftDue] = useState<Date | null>(() => toDateOnly(dueDate));
  const [draftTime, setDraftTime] = useState(() => dueTime(dueDate));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [nowMs] = useState(() => Date.now());
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start', {
    allowAnchorOverlap: true,
  });
  const popup = usePopup(open, rootRef, panelRef, setOpen, 'input');

  const dueTimeMs = dueDate ? new Date(dueDate).getTime() : Number.NaN;
  const overdue = !completed && Boolean(dueDate) && !Number.isNaN(dueTimeMs) && dueTimeMs < nowMs;
  const state = completed ? 'complete' : overdue ? 'overdue' : 'default';

  function openEditor(button: HTMLButtonElement) {
    if (readOnly || pending) return;
    opener.current = button;
    setDraftDue(toDateOnly(dueDate));
    setDraftTime(dueTime(dueDate));
    setError('');
    setOpen(true);
  }

  function closeEditor() {
    popup.close(false);
    (opener.current ?? triggerRef.current)?.focus({ preventScroll: true });
  }

  async function commit(nextDate: Date | null) {
    if (readOnly || pending || busy.current) return;
    const nextDue = combineDue(nextDate, draftTime, dueDate);
    if (nextDate && !nextDue) {
      setError(fa ? 'زمان مهلت نامعتبر است.' : 'Due time is invalid.');
      return;
    }
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await onChange(nextDue);
      closeEditor();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : fa
            ? 'مهلت ذخیره نشد.'
            : 'Could not save the due date.',
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'تاریخ‌ها' : 'Dates'}</span>
      <div ref={rootRef} className="relative flex flex-wrap items-center gap-2">
        {dueDate ? (
          <button
            type="button"
            className="card-date-badge"
            data-state={state}
            disabled={readOnly}
            onClick={(event) => openEditor(event.currentTarget)}
          >
            <CalendarIcon className="size-3.5" />
            {formatTaskDate(dueDate, fa ? 'fa-IR' : 'en-US')}
            {completed
              ? fa
                ? ' · تکمیل'
                : ' · Done'
              : overdue
                ? fa
                  ? ' · دیرکرد'
                  : ' · Overdue'
                : ''}
          </button>
        ) : null}
        {!readOnly && (
          <Button
            ref={triggerRef}
            variant="outline"
            size="sm"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            onClick={(event) => {
              if (open) closeEditor();
              else openEditor(event.currentTarget);
            }}
          >
            <CalendarIcon />
            {dueDate ? (fa ? 'ویرایش تاریخ' : 'Edit date') : fa ? 'افزودن تاریخ' : 'Add date'}
          </Button>
        )}
        {open && !readOnly && typeof document !== 'undefined' ? (
          <OverlayPortal>
            <div
              ref={panelRef}
              id={panelId}
              role="dialog"
              tabIndex={-1}
              aria-label={fa ? 'انتخاب مهلت' : 'Choose due date'}
              className="card-dates-popover"
              style={panelStyle}
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                closeEditor();
              }}
              lang={fa ? 'fa' : 'en'}
              dir={fa ? 'rtl' : 'ltr'}
            >
              <DatePicker
                value={draftDue}
                disabled={pending || saving}
                onChange={(next) => void commit(next)}
                locale={fa ? 'fa-IR' : 'en-US'}
                {...(fa ? { calendar: 'persian' as const } : {})}
                labels={
                  fa
                    ? { apply: 'ذخیره', clear: 'حذف مهلت', previous: 'ماه قبل', next: 'ماه بعد' }
                    : { apply: 'Save', clear: 'Remove due date' }
                }
              >
                <TextInput
                  dir="ltr"
                  label={fa ? 'زمان مهلت' : 'Due time'}
                  type="time"
                  disabled={pending || saving}
                  value={draftTime}
                  onChange={(event) => setDraftTime(event.target.value)}
                />
                {error ? (
                  <p role="alert" className="m-0 text-sm text-danger-foreground">
                    {error}
                  </p>
                ) : null}
                <Button size="sm" variant="ghost" onClick={closeEditor}>
                  {fa ? 'انصراف' : 'Cancel'}
                </Button>
              </DatePicker>
            </div>
          </OverlayPortal>
        ) : null}
      </div>
    </div>
  );
}
