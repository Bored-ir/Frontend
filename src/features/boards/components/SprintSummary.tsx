import type { Ref } from 'react';
import { ProgressBar, ProgressRing } from '../../../shared/ui/primitives/Progress';
import { StatCard } from '../../../shared/ui/primitives/StatCard';
import { AvatarGroup } from '../../../shared/ui/primitives/Avatar';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { CalendarIcon, CheckIcon, SprintIcon } from '../../../shared/ui/primitives/icons';
import type { SprintBoardData, BoardLocale } from '../types/board-types';
import { boardCopy } from '../lib/board-copy';

export function SprintSummary({
  data,
  locale,
  mobileRef,
}: {
  data: SprintBoardData;
  locale: BoardLocale;
  mobileRef: Ref<HTMLDivElement>;
}) {
  const copy = boardCopy[locale];
  const completedIds = new Set(
    data.columns.filter((column) => column.completion === 'complete').map((column) => column.id),
  );
  const completed = data.tasks.filter((task) => completedIds.has(task.columnId));
  const points = data.tasks.reduce((sum, task) => sum + (task.points ?? 0), 0);
  const completedPoints = completed.reduce((sum, task) => sum + (task.points ?? 0), 0);
  const percent = data.tasks.length ? Math.round((completed.length / data.tasks.length) * 100) : 0;
  const metrics = [
    {
      id: 'progress',
      label: copy.progress,
      badge: locale === 'fa' ? 'در مسیر' : 'On track',
      value: completed.length,
      max: data.tasks.length || 1,
      text: `${percent}%`,
      detail: `${completed.length} / ${data.tasks.length} ${locale === 'fa' ? 'وظیفه' : 'tasks'}`,
      color: 'purple',
    },
    {
      id: 'capacity',
      label: copy.capacity,
      badge: locale === 'fa' ? 'برنامه‌ریزی‌شده' : 'Allocated',
      value: points,
      max: 56,
      text: `${points} / 56`,
      detail: locale === 'fa' ? 'امتیاز اختصاص‌یافته' : 'points assigned',
      color: 'mixed',
    },
    {
      id: 'completed',
      label: copy.velocity,
      badge: locale === 'fa' ? 'چرخهٔ جاری' : 'This cycle',
      value: completedPoints,
      max: points || 1,
      text: `${completedPoints}`,
      detail: locale === 'fa' ? 'امتیاز تکمیل‌شده' : 'points completed',
      color: 'peach',
    },
    {
      id: 'timeline',
      label: copy.timeline,
      badge: locale === 'fa' ? '۱۴ روز' : '14-day cycle',
      value: 8,
      max: 14,
      text: locale === 'fa' ? 'روز ۸ از ۱۴' : 'Day 8 of 14',
      detail: locale === 'fa' ? '۲۸ اکتبر · پایان چرخه' : 'Oct 28 · cycle ends',
      color: 'mixed',
    },
  ];
  return (
    <>
      <div className="sprint-mobile-summary" ref={mobileRef}>
        <div className="sprint-mobile-heading">
          <h1>
            {copy.sprint} <Badge tone="primary">{copy.active}</Badge>
          </h1>
          <AvatarGroup people={data.people} max={3} />
        </div>
        <p>
          <CalendarIcon />
          <bdi>Oct 14 – Oct 28, 2024</bdi>
        </p>
        <div className="sprint-mobile-ring">
          <ProgressRing
            label={copy.progress}
            value={completed.length}
            max={data.tasks.length || 1}
            valueText={`${percent}%`}
          />
          <div>
            <span>
              <i className="sprint-status-dot tone-purple" />
              {copy.progress}
              <strong>{percent}%</strong>
            </span>
            <span>
              <i className="sprint-status-dot tone-purple" />
              {locale === 'fa' ? 'امتیازها' : 'Workload'}
              <strong>
                <bdi dir="ltr">{points} / 56</bdi>
              </strong>
            </span>
            <span>
              <i className="sprint-status-dot tone-peach" />
              {locale === 'fa' ? 'تکمیل‌شده' : 'Completed'}
              <strong>
                <bdi dir="ltr">
                  {completed.length} / {data.tasks.length}
                </bdi>
              </strong>
            </span>
          </div>
        </div>
        <div className="sprint-mobile-grid">
          {metrics.map((metric) => (
            <div key={metric.id} data-metric={metric.id}>
              <StatCard
                label={metric.label}
                value={<bdi dir={metric.id === 'timeline' ? 'auto' : 'ltr'}>{metric.text}</bdi>}
                supportingText={
                  <bdi dir={metric.id === 'progress' ? 'ltr' : 'auto'}>
                    {metric.id === 'timeline' ? copy.remaining : metric.detail}
                  </bdi>
                }
                density="compact"
              />
              <ProgressBar label={metric.label} value={metric.value} max={metric.max} />
            </div>
          ))}
        </div>
      </div>
      <section
        className="sprint-metrics"
        aria-label={locale === 'fa' ? 'آمار اسپرینت' : 'Sprint statistics'}
      >
        {metrics.map((metric, index) => (
          <div key={metric.id} className="sprint-metric">
            <div>
              <span>
                {index === 0 ? <CheckIcon /> : <SprintIcon />}
                {metric.label}
              </span>
              <Badge>{metric.badge}</Badge>
              <strong>
                <bdi dir={metric.id === 'timeline' ? 'auto' : 'ltr'}>{metric.text}</bdi>
                <small>
                  <bdi dir={metric.id === 'progress' ? 'ltr' : 'auto'}>{metric.detail}</bdi>
                </small>
              </strong>
            </div>
            <ProgressBar
              label={metric.label}
              value={metric.value}
              max={metric.max}
              fillClassName={`sprint-metric-fill-${metric.color}`}
            />
          </div>
        ))}
      </section>
    </>
  );
}
