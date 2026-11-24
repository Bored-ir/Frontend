import type { Ref } from 'react';
import type { BoardStatus } from '../api/board-schemas';
import type { BoardLocale } from '../types/board-types';
import { StatCard } from '../../../shared/ui/primitives/StatCard';
import { ProgressBar } from '../../../shared/ui/primitives/Progress';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { formatSprintRemaining } from '../lib/sprint-timing';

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
      detail: (
        <bdi dir="ltr">
          {status.sprint_progress.completed_cards} / {status.sprint_progress.total_cards}
        </bdi>
      ),
      value: status.sprint_progress.percentage,
      color: 'purple',
    },
    {
      label: fa ? 'پیشرفت برد' : 'Board progress',
      text: `${status.board_progress.percentage}%`,
      detail: (
        <bdi dir="ltr">
          {status.board_progress.completed_cards} / {status.board_progress.total_cards}
        </bdi>
      ),
      value: status.board_progress.percentage,
      color: 'purple',
    },
    {
      label: fa ? 'ظرفیت' : 'Capacity',
      text: `${status.capacity.cards_in_sprint} / ${status.capacity.capacity ?? '∞'}`,
      detail: fa ? 'کارت در اسپرینت' : 'cards in sprint',
      value: status.capacity.percentage,
      color: 'peach',
    },
    {
      label: fa ? 'زمان‌بندی' : 'Timeline',
      text: `${status.sprint_day ?? '—'} / ${status.sprint_duration_days}`,
      detail: formatSprintRemaining(status, locale) ?? '—',
      value: status.elapsed_percentage,
      color: 'mixed',
    },
  ];
  return (
    <div ref={mobileRef}>
      <section
        className="sprint-mobile-summary"
        aria-label={fa ? 'آمار اسپرینت' : 'Sprint statistics'}
      >
        <div className="sprint-mobile-grid">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <StatCard
                label={metric.label}
                value={<bdi dir="ltr">{metric.text}</bdi>}
                supportingText={metric.detail}
                density="compact"
              />
              {metric.value !== null && (
                <ProgressBar
                  label={metric.label}
                  value={metric.value}
                  fillClassName={`sprint-metric-fill-${metric.color}`}
                />
              )}
            </div>
          ))}
        </div>
      </section>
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
                <bdi dir="ltr">{metric.text}</bdi>
                <small>{metric.detail}</small>
              </strong>
            </div>
            {metric.value !== null && (
              <ProgressBar
                label={metric.label}
                value={metric.value}
                fillClassName={`sprint-metric-fill-${metric.color}`}
              />
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
