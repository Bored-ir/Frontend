import type { ReactNode } from 'react';
import type { BoardDto, BoardStatus } from '../api/board-schemas';
import type { BoardLocale, SprintBoardData } from '../types/board-types';
import {
  formatSprintElapsed,
  formatSprintRemaining,
  formatSprintStart,
  sprintCalendar,
  sprintStatus,
} from '../lib/sprint-timing';
import { boardThemePresets, coverImageIdToPresetId } from '../lib/board-theme';
import { tr } from '../../../shared/config/locale';
import { ApiBoardState } from './ApiBoardState';

export function BoardInformation({
  board,
  locale,
  number,
  current,
  status,
  error,
  retry,
}: {
  board: BoardDto & Pick<SprintBoardData, 'backgroundColor'>;
  locale: BoardLocale;
  number: number | undefined;
  current: number | undefined;
  status: BoardStatus | undefined;
  error: Error | null;
  retry: () => void;
}) {
  const t = (en: string, fa: string) => tr(locale, en, fa);
  const format = new Intl.NumberFormat(locale, { useGrouping: false });
  const timing = status?.sprint_number === number ? status : undefined;
  const start = timing?.sprint_start_at;
  const duration = timing?.sprint_duration_days ?? board.sprint_duration_days;
  const presetId = coverImageIdToPresetId(board.cover_image_id);
  const preset =
    board.cover_image_id && presetId === 'default'
      ? undefined
      : boardThemePresets.find((item) => item.id === presetId);
  function field(label: string, value: ReactNode) {
    return (
      <div className="py-2">
        <dt className="text-sm text-text-muted">{label}</dt>
        <dd className="whitespace-pre-wrap wrap-anywhere">
          <bdi>{value || '—'}</bdi>
        </dd>
      </div>
    );
  }
  const surface = 'min-w-0 rounded-card border border-border bg-surface p-5 shadow-sm';
  return (
    <div className="mx-auto grid max-w-5xl gap-4 p-4 lg:grid-cols-2">
      <section className={surface}>
        <h1 className="text-lg font-semibold text-primary-foreground">
          {t('Board information', 'اطلاعات برد')}
        </h1>
        <dl>
          {field(t('Board name', 'نام برد'), board.name)}
          {field(
            t('Description', 'توضیحات'),
            board.description.trim() || t('No description', 'بدون توضیحات'),
          )}
          {field(t('Category', 'دسته‌بندی'), board.category.trim())}
          {field(
            t('Background', 'پس‌زمینه'),
            board.background_image_url
              ? t('Custom image', 'تصویر سفارشی')
              : preset && (
                  <>
                    {preset.image && <img src={preset.image} width={96} height={54} alt="" />}
                    {preset.label[locale]}
                  </>
                ),
          )}
          {field(
            t('Background color', 'رنگ پس‌زمینه'),
            board.backgroundColor && (
              <>
                <span
                  className="inline-block size-4 rounded-full border border-border"
                  style={{ backgroundColor: board.backgroundColor }}
                />{' '}
                {board.backgroundColor}
              </>
            ),
          )}
          {field(
            t('Board status', 'وضعیت برد'),
            board.is_archived ? t('Archived', 'بایگانی‌شده') : t('Active', 'فعال'),
          )}
        </dl>
      </section>
      <section className={surface}>
        <h2 className="text-lg font-semibold text-primary-foreground">
          {t('Sprint information', 'اطلاعات اسپرینت')}
        </h2>
        <dl>
          {field(t('Sprint number', 'شمارهٔ اسپرینت'), number && format.format(number))}
          {field(t('Sprint status', 'وضعیت اسپرینت'), sprintStatus(locale, number, current))}
          {field(
            t('Duration', 'مدت'),
            duration > 0 &&
              format.format(duration) + ' ' + t(duration === 1 ? 'day' : 'days', 'روز'),
          )}
          {field(
            t('Date range', 'بازهٔ زمانی'),
            <span className="sprint-calendar-range">
              {sprintCalendar(timing, locale)?.dateRange ?? '—'}
            </span>,
          )}
          {field(
            t('Sprint started (UTC)', 'شروع اسپرینت (UTC)'),
            start && <time dateTime={start}>{formatSprintStart(start, locale)}</time>,
          )}
          {field(
            t('Elapsed', 'سپری‌شده'),
            timing && start && formatSprintElapsed(timing.elapsed_days, locale),
          )}
          {field(t('Remaining', 'باقی‌مانده'), timing && formatSprintRemaining(timing, locale))}
        </dl>
        {error ? (
          <ApiBoardState locale={locale} error={error} onRetry={retry} />
        ) : (
          number && !timing && <p role="status">{t('Loading…', 'در حال بارگیری…')}</p>
        )}
      </section>
    </div>
  );
}
