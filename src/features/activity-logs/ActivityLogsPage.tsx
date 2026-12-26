import { AppLink } from '../../shared/ui/navigation/AppLink';
import { Fragment, useRef, type ReactNode } from 'react';
import { tr, type Language } from '../../shared/config/locale';
import { glassPanelClass } from '../../shared/ui/glass';
import { Avatar } from '../../shared/ui/primitives/Avatar';
import { Badge } from '../../shared/ui/primitives/Badge';
import { Button } from '../../shared/ui/primitives/Button';
import { MemberAvatar } from '../profile/profile';
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '../../shared/ui/primitives/icons';
import {
  presentActivity,
  type PresentedActivity,
  type TimelineEntry,
} from './activity-presentation';

type Props = {
  locale: Language;
  boardName: string;
  boardHref: string | undefined;
  filters: ReactNode;
  filtered: boolean;
  invalid: boolean;
  entries: TimelineEntry[];
  loading: boolean;
  page: number;
  busy: boolean;
  error: boolean;
  last: number;
  onPageChange: (page: number) => void;
  onRetry: () => void;
};

export function ActivityLogsPage({
  locale,
  boardName,
  boardHref,
  filters,
  filtered,
  invalid,
  entries,
  loading,
  page,
  busy,
  error,
  last,
  onPageChange,
  onRetry,
}: Props) {
  const timeline = useRef<HTMLElement>(null);
  function changePage(next: number) {
    if (next > page) {
      timeline.current?.focus();
      timeline.current?.scrollIntoView();
    }
    onPageChange(next);
  }
  const formatDay = new Intl.DateTimeFormat(locale, { dateStyle: 'long' });
  const formatTime = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
  const groups = new Map<string, TimelineEntry[]>();
  for (const entry of entries) {
    const day = formatDay.format(new Date(entry.createdAt));
    const group = groups.get(day);
    if (group) group.push(entry);
    else groups.set(day, [entry]);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">
            {tr(locale, 'Activity Logs', 'گزارش فعالیت‌ها')}
          </h1>
          <p className="mt-1 text-sm wrap-anywhere text-text-muted">
            {boardHref ? (
              <AppLink
                href={boardHref}
                className="text-primary-foreground underline underline-offset-2"
              >
                <bdi>{boardName}</bdi>
              </AppLink>
            ) : (
              <bdi>{boardName}</bdi>
            )}
          </p>
        </div>
        <Badge className="border border-glass-border bg-glass-strong">
          {filtered
            ? tr(locale, 'Filtered activity', 'فعالیت‌های فیلترشده')
            : tr(locale, 'All board activity', 'همهٔ فعالیت‌های برد')}
        </Badge>
      </header>
      {filters}
      <section
        ref={timeline}
        tabIndex={-1}
        className={`${glassPanelClass} activity-timeline rounded-glass px-4 sm:px-6`}
        aria-label={tr(locale, 'Activity timeline', 'گاه‌شمار فعالیت‌ها')}
      >
        {loading && (
          <p className="py-6 text-sm text-text-muted" role="status">
            {tr(locale, 'Loading activity…', 'در حال بارگذاری فعالیت‌ها…')}
          </p>
        )}
        {!invalid && !loading && !error && !entries.length && (
          <p className="py-6 text-sm text-text-muted" role="status">
            {filtered
              ? tr(locale, 'No matching activity.', 'فعالیت مطابقی پیدا نشد.')
              : tr(
                  locale,
                  'No activity has been recorded on this board yet.',
                  'هنوز فعالیتی برای این برد ثبت نشده است.',
                )}
          </p>
        )}
        {Array.from(groups, ([day, records]) => (
          <div className="pt-5 pb-3 not-first:pt-4 sm:not-first:pt-5" key={day}>
            <h2 className="mb-1.5 flex items-center gap-3 text-sm font-semibold text-primary-foreground">
              <bdi className="rounded-md border border-glass-border bg-glass-field px-2.5 py-1">
                {day}
              </bdi>
              <span className="h-px flex-1 bg-border/50" aria-hidden="true" />
            </h2>
            <ol
              role="list"
              className="relative before:absolute before:inset-y-5 before:start-1 before:w-px before:bg-primary/25"
            >
              {records.map((entry) => (
                <ActivityRow
                  key={entry.id}
                  locale={locale}
                  entry={entry}
                  time={formatTime.format(new Date(entry.createdAt))}
                />
              ))}
            </ol>
          </div>
        ))}
        {error && (
          <div className="flex flex-wrap items-center gap-3 py-4">
            <p className="text-sm text-danger-foreground" role="alert">
              {tr(locale, 'Activity could not be loaded.', 'بارگذاری فعالیت‌ها انجام نشد.')}
            </p>
            <Button variant="outline" size="sm" surface="glass" disabled={busy} onClick={onRetry}>
              {tr(locale, 'Retry', 'تلاش دوباره')}
            </Button>
          </div>
        )}
        {last > 1 && !invalid && !error && !loading && (
          <ActivityPagination
            locale={locale}
            page={page}
            last={last}
            busy={busy}
            onChange={changePage}
          />
        )}
      </section>
    </div>
  );
}

function ActivityPagination({
  locale,
  page,
  last,
  busy,
  onChange,
}: {
  locale: Language;
  page: number;
  last: number;
  busy: boolean;
  onChange: (page: number) => void;
}) {
  const start = Math.max(2, Math.min(page - 1, last - 3));
  const numbers = [1];
  for (let i = start; i < last && i < start + 3; i++) numbers.push(i);
  numbers.push(last);
  return (
    <nav aria-label={tr(locale, 'Activity pages', 'صفحه‌های فعالیت')} className="activity-pages">
      <Button
        variant="ghost"
        size="icon"
        disabled={busy || page === 1}
        aria-label={tr(locale, 'Previous', 'قبلی')}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeftIcon aria-hidden="true" className="size-4 rtl:rotate-180" />
      </Button>
      {numbers.map((number, index) => {
        const current = number === page;
        const label = number.toLocaleString(locale);
        return (
          <Fragment key={number}>
            {number - (numbers[index - 1] ?? 0) > 1 && <span aria-hidden="true">…</span>}
            <Button
              size="icon"
              variant={current ? 'primary' : 'ghost'}
              aria-current={current ? 'page' : undefined}
              aria-label={tr(locale, `Page ${label}`, `صفحهٔ ${label}`)}
              disabled={busy}
              onClick={() => onChange(number)}
            >
              {label}
            </Button>
          </Fragment>
        );
      })}
      <Button
        variant="ghost"
        size="icon"
        disabled={busy || page === last}
        aria-label={tr(locale, 'Next', 'بعدی')}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRightIcon aria-hidden="true" className="size-4 rtl:rotate-180" />
      </Button>
    </nav>
  );
}

function ActivityRow({
  locale,
  entry,
  time,
}: {
  locale: Language;
  entry: TimelineEntry;
  time: string;
}) {
  const { actor, action, subject, detail } = presentActivity(entry, locale);
  const { createdAt, target } = entry;
  return (
    <li className="group relative ps-4 before:absolute before:start-0 before:top-5 before:size-2 before:rounded-full before:bg-primary/65 sm:ps-6">
      <div className="flex items-start gap-2.5 border-b border-border/35 py-2.5 text-sm group-last:border-b-0 sm:gap-3">
        {entry.actorId ? (
          <MemberAvatar
            userId={entry.actorId}
            name={actor}
            size="sm"
            className={
              entry.actorAvatarColor
                ? 'border-glass-border'
                : 'border-glass-border bg-primary-soft! text-primary-foreground!'
            }
            {...(entry.actorAvatarColor ? { avatarColor: entry.actorAvatarColor } : {})}
            {...(entry.actorAvatarTextColor ? { avatarTextColor: entry.actorAvatarTextColor } : {})}
          />
        ) : (
          <Avatar
            name={actor}
            size="sm"
            aria-hidden="true"
            className="border-glass-border bg-primary-soft! text-primary-foreground!"
          />
        )}
        <div className="min-w-0 flex-1 wrap-anywhere">
          <div className="grid items-baseline gap-x-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <p className="leading-6">
              <strong className="font-semibold">
                <bdi>{actor}</bdi>
              </strong>{' '}
              <span className="px-0.5 text-text-muted" aria-hidden="true">
                ·
              </span>{' '}
              <span className="text-text-muted">{action}</span>
            </p>
            <time
              className="sm:text-end text-xs whitespace-nowrap text-text-muted tabular-nums"
              dateTime={createdAt}
            >
              <bdi>{time}</bdi>
            </time>
          </div>
          {subject && (
            <p
              className={
                subject.kind === 'title'
                  ? 'max-w-[70ch] font-medium'
                  : 'max-w-[70ch] whitespace-pre-line text-text-muted'
              }
            >
              <bdi>{subject.text}</bdi>
            </p>
          )}
          {target &&
            (target.href ? (
              <AppLink
                className="inline-block rounded py-1 text-primary-foreground underline underline-offset-2 focus-visible:shadow-focus"
                href={target.href}
              >
                <bdi>{target.label}</bdi>
                {!subject &&
                  target.title &&
                  !action.includes(target.title) &&
                  target.label !== target.title && (
                    <>
                      {' '}
                      · <bdi>{target.title}</bdi>
                    </>
                  )}
              </AppLink>
            ) : (
              <p className="text-xs text-text-muted">{target.label}</p>
            ))}
          {detail && <ActivityDetail detail={detail} locale={locale} />}
        </div>
      </div>
    </li>
  );
}

const transitionTone = {
  neutral: 'text-text',
  accent: 'text-primary-foreground',
  success: 'text-success-foreground',
};

function ActivityDetail({
  detail,
  locale,
}: {
  detail: NonNullable<PresentedActivity['detail']>;
  locale: Language;
}) {
  if (detail.kind === 'note') {
    return (
      <p className="mt-1 text-xs text-text-muted">
        <bdi>{detail.text}</bdi>
      </p>
    );
  }

  return (
    <p className="mt-1 flex max-w-[70ch] flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-text-muted">
      {detail.label && <bdi className="font-medium">{detail.label}</bdi>}
      {detail.kind === 'value' ? (
        <ActivityValue parts={detail.value} locale={locale} className="text-text" />
      ) : (
        <>
          <ActivityValue parts={detail.before} locale={locale} />
          <ArrowRightIcon
            className="size-3 shrink-0 self-center rtl:rotate-180"
            aria-hidden="true"
          />
          <span className="sr-only">{tr(locale, 'changed to', 'تغییر کرد به')}</span>
          <ActivityValue
            parts={detail.after}
            locale={locale}
            className={`font-medium ${transitionTone[detail.tone]}`}
          />
        </>
      )}
    </p>
  );
}

function ActivityValue({
  parts,
  locale,
  className,
}: {
  parts: string[];
  locale: Language;
  className?: string;
}) {
  const separator = tr(locale, ', ', '، ');
  return (
    <span className={className}>
      {parts.map((part, index) => (
        <Fragment key={`${index}-${part}`}>
          {index > 0 && separator}
          <bdi>{part}</bdi>
        </Fragment>
      ))}
    </span>
  );
}
