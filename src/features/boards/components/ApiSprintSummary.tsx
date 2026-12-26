import type { BoardStatus } from '../api/board-schemas';
import type { BoardLocale } from '../types/board-types';
import { ProgressBar } from '../../../shared/ui/primitives/Progress';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { formatSprintRemaining } from '../lib/sprint-timing';

export function ApiSprintSummary({ status, locale }: { status: BoardStatus; locale: BoardLocale }) {
  const fa = locale === 'fa';
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const metrics = [
    {
      label: fa ? 'پیشرفت اسپرینت' : 'Sprint progress',
      text: `${format.format(status.sprint_progress.percentage)}%`,
      detail: (
        <bdi dir="ltr">
          {format.format(status.sprint_progress.completed_cards)} /{' '}
          {format.format(status.sprint_progress.total_cards)}
        </bdi>
      ),
      value: status.sprint_progress.percentage,
    },
    {
      label: fa ? 'پیشرفت برد' : 'Board progress',
      text: `${format.format(status.board_progress.percentage)}%`,
      detail: (
        <bdi dir="ltr">
          {format.format(status.board_progress.completed_cards)} /{' '}
          {format.format(status.board_progress.total_cards)}
        </bdi>
      ),
      value: status.board_progress.percentage,
    },
    {
      label: fa ? 'زمان‌بندی' : 'Timeline',
      text: format.format(status.elapsed_percentage) + '%',
      days:
        (status.sprint_day === null ? '—' : format.format(status.sprint_day)) +
        ' / ' +
        format.format(status.sprint_duration_days),
      detail: formatSprintRemaining(status, locale) ?? '—',
      value: status.elapsed_percentage,
    },
  ];
  return (
    <section
      aria-label={fa ? 'آمار اسپرینت' : 'Sprint statistics'}
      className="grid gap-3 md:grid-cols-3"
    >
      {metrics.map((metric) => (
        <div
          className="rounded-card border border-border bg-surface p-4 shadow-sm"
          key={metric.label}
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-sm font-medium">
            {metric.label}
            {metric.days && status.is_sprint_overdue && (
              <Badge tone="review">{fa ? 'عقب‌افتاده' : 'Overdue'}</Badge>
            )}
          </div>
          <div className="my-2 flex flex-wrap items-baseline justify-between gap-1">
            <strong className="text-2xl text-primary-foreground">
              <bdi dir="ltr">{metric.text}</bdi>
            </strong>
            <span className="text-sm text-text-muted">
              {metric.days && (
                <>
                  <bdi dir="ltr">{metric.days}</bdi> ·{' '}
                </>
              )}
              {metric.detail}
            </span>
          </div>
          <ProgressBar
            label={metric.label}
            value={metric.value}
            fillClassName="sprint-metric-fill"
          />
        </div>
      ))}
    </section>
  );
}
