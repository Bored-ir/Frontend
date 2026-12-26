import { formatDateOnlyRange, tr } from '../../../shared/config/locale';
import type { SprintCalendar } from '../../../shared/ui/navigation/SprintCalendarChip';
import type { BoardStatus } from '../api/board-schemas';
import type { BoardLocale } from '../types/board-types';

export type SprintTiming = Pick<
  BoardStatus,
  | 'sprint_start_at'
  | 'sprint_duration_days'
  | 'sprint_day'
  | 'elapsed_days'
  | 'remaining_days'
  | 'is_sprint_overdue'
>;

export function sprintCalendar(
  timing: SprintTiming | undefined,
  locale: BoardLocale,
): SprintCalendar | undefined {
  if (!timing?.sprint_start_at || timing.sprint_duration_days < 1) return undefined;
  // Board status supplies the selected start. Burndown's reporting days are UTC and inclusive.
  const start = new Date(timing.sprint_start_at);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + timing.sprint_duration_days - 1);
  if (!Number.isFinite(end.getTime())) return undefined;
  const start_date = start.toISOString().slice(0, 10);
  const end_date = end.toISOString().slice(0, 10);
  return {
    dates: { start_date, end_date },
    dateRange: formatDateOnlyRange(start_date, end_date, locale),
    day: timing.sprint_day,
    duration: timing.sprint_duration_days,
  };
}

export function formatSprintStart(startAt: string, locale: BoardLocale) {
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(startAt));
}

export function formatSprintElapsed(days: number, locale: BoardLocale) {
  return locale === 'fa'
    ? `${new Intl.NumberFormat('fa-IR').format(days)} روز سپری‌شده`
    : `${days} ${days === 1 ? 'day' : 'days'} elapsed`;
}

export function formatSprintRemaining(timing: SprintTiming, locale: BoardLocale) {
  if (timing.is_sprint_overdue || timing.remaining_days < 0)
    return locale === 'fa' ? 'عقب‌افتاده' : 'Overdue';
  if (!timing.sprint_start_at) return null;
  const days = timing.remaining_days;
  return locale === 'fa'
    ? `${new Intl.NumberFormat('fa-IR').format(days)} روز باقی‌مانده`
    : `${days} ${days === 1 ? 'day' : 'days'} remaining`;
}

export function sprintStatus(
  locale: BoardLocale,
  number: number | undefined,
  current: number | undefined,
) {
  if (!number || !current || number > current) return '';
  return number === current
    ? tr(locale, 'Current sprint', 'اسپرینت جاری')
    : tr(locale, 'Historical sprint', 'اسپرینت گذشته');
}
