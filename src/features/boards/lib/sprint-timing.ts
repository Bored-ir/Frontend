import type { BoardStatus } from '../api/board-schemas';
import type { BoardLocale } from '../types/board-types';

export type SprintTiming = Pick<
  BoardStatus,
  | 'sprint_start_at'
  | 'sprint_duration_days'
  | 'elapsed_days'
  | 'remaining_days'
  | 'is_sprint_overdue'
>;

function sprintDateFormatter(
  startAt: string,
  locale: BoardLocale,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-US', {
    ...options,
    timeZone: startAt.endsWith('Z') ? 'UTC' : startAt.slice(-6),
  });
}

export function formatSprintDateRange(startAt: string, endOffsetDays: number, locale: BoardLocale) {
  const start = new Date(startAt);
  const end = new Date(start.getTime() + endOffsetDays * 86_400_000);
  return sprintDateFormatter(startAt, locale, { dateStyle: 'medium' }).formatRange(start, end);
}

export function formatSprintStart(startAt: string, locale: BoardLocale) {
  return sprintDateFormatter(startAt, locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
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
