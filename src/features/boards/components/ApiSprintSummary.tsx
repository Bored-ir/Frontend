import type { Ref } from 'react';
import type { BoardStatus } from '../api/board-schemas';
import type { BoardLocale } from '../types/board-types';
import { StatCard } from '../../../shared/ui/primitives/StatCard';
import { ProgressBar } from '../../../shared/ui/primitives/Progress';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { formatTaskDate } from '../../tasks/public-api';

export function ApiSprintSummary({
  status,
  locale,
  mobileRef,
}: {
  status: BoardStatus;
  locale: BoardLocale;
  mobileRef: Ref<HTMLDivElement>;
}) {
  const fa = locale === 'fa';
  const metrics = [
    {
      label: fa ? 'پیشرفت اسپرینت' : 'Sprint progress',
      text: `${status.sprint_progress.percentage}%`,
      detail: `${status.sprint_progress.completed_cards} / ${status.sprint_progress.total_cards}`,
      value: status.sprint_progress.percentage,
    },
    {
      label: fa ? 'پیشرفت برد' : 'Board progress',
      text: `${status.board_progress.percentage}%`,
      detail: `${status.board_progress.completed_cards} / ${status.board_progress.total_cards}`,
      value: status.board_progress.percentage,
    },
    {
      label: fa ? 'ظرفیت' : 'Capacity',
      text: `${status.capacity.cards_in_sprint} / ${status.capacity.capacity ?? '∞'}`,
      detail: fa ? 'کارت در اسپرینت' : 'cards in sprint',
      value: status.capacity.percentage,
    },
    {
      label: fa ? 'زمان‌بندی' : 'Timeline',
      text: `${status.sprint_day ?? '—'} / ${status.sprint_duration_days}`,
      detail: `${status.remaining_days} ${fa ? 'روز باقی‌مانده' : 'days remaining'}`,
      value: status.elapsed_percentage,
    },
  ];
  return (
    <div ref={mobileRef}>
      <div className="sprint-mobile-summary">
        <h1>
          {status.board_name} · {fa ? 'اسپرینت' : 'Sprint'} {status.sprint_number}
        </h1>
        <div className="sprint-mobile-grid">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <StatCard
                label={metric.label}
                value={<bdi>{metric.text}</bdi>}
                supportingText={metric.detail}
                density="compact"
              />
              {metric.value !== null && (
                <ProgressBar label={metric.label} value={metric.value} max={100} />
              )}
            </div>
          ))}
        </div>
      </div>
      <section className="sprint-metrics" aria-label={fa ? 'آمار اسپرینت' : 'Sprint statistics'}>
        {metrics.map((metric) => (
          <div className="sprint-metric" key={metric.label}>
            <div>
              <span>{metric.label}</span>
              <Badge>
                {status.is_sprint_overdue
                  ? fa
                    ? 'عقب‌افتاده'
                    : 'Overdue'
                  : fa
                    ? 'سرور'
                    : 'Server'}
              </Badge>
              <strong>
                <bdi>{metric.text}</bdi>
                <small>{metric.detail}</small>
              </strong>
            </div>
            {metric.value !== null && (
              <ProgressBar label={metric.label} value={metric.value} max={100} />
            )}
          </div>
        ))}
      </section>
      <p className="sprint-order-hint">
        {fa ? 'شروع اسپرینت' : 'Sprint started'}:{' '}
        {formatTaskDate(status.sprint_start_at, fa ? 'fa-IR' : 'en-US') || '—'} ·{' '}
        {status.elapsed_days} {fa ? 'روز سپری‌شده' : 'days elapsed'}
      </p>
    </div>
  );
}
