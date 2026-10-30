import { useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';
import { InlineAlert } from '../feedback/InlineAlert';
import { Button } from '../primitives/Button';

export type BurndownObservation = {
  id: string;
  label: string;
  ideal: number | null;
  actual: number | null;
};
export type BurndownData =
  | { state: 'ready'; observations: readonly BurndownObservation[] }
  | { state: 'loading' }
  | { state: 'empty'; message: string }
  | { state: 'error'; message: string; onRetry?: () => void };
export type BurndownChartProps = {
  title: string;
  description?: string;
  unit: string;
  data: BurndownData;
  surface?: UiSurface;
  locale?: string;
  labels?: {
    ideal: string;
    actual: string;
    missing: string;
    table: string;
    observation: string;
    loading: string;
    empty: string;
    retry: string;
  };
};
const defaultLabels = {
  ideal: 'Ideal',
  actual: 'Actual',
  missing: 'Not observed',
  table: 'View source data',
  observation: 'Observation',
  loading: 'Loading observations…',
  empty: 'No observations yet.',
  retry: 'Retry',
};
const valid = (value: number | null) => value !== null && Number.isFinite(value) && value >= 0;

export function BurndownChart({
  title,
  description,
  unit,
  data,
  surface = 'solid',
  locale = 'en',
  labels = defaultLabels,
}: BurndownChartProps) {
  const titleId = useId();
  const [selected, setSelected] = useState<string | null>(null);
  const inspectors = useRef<HTMLDivElement>(null);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const observations = data.state === 'ready' ? data.observations : [];
  const active = observations.find((point) => point.id === selected) ?? observations[0];
  const format = (value: number | null) =>
    valid(value) ? number.format(value ?? 0) : labels.missing;
  const ceiling = Math.max(
    4,
    Math.ceil(
      Math.max(
        0,
        ...observations
          .flatMap((point) => [point.ideal, point.actual])
          .filter((value): value is number => valid(value)),
      ) / 4,
    ) * 4,
  );
  const x = (index: number) =>
    observations.length < 2 ? 50 : (index / (observations.length - 1)) * 100;
  const y = (value: number) => 100 - (value / ceiling) * 100;
  function segments(series: 'ideal' | 'actual') {
    const result: string[][] = [];
    let run: string[] = [];
    observations.forEach((point, index) => {
      const value = point[series];
      if (valid(value) && value !== null) run.push(x(index) + ',' + y(value));
      else if (run.length) {
        result.push(run);
        run = [];
      }
    });
    if (run.length) result.push(run);
    return result;
  }
  return (
    <figure
      aria-labelledby={titleId}
      className={cn(
        'min-w-0 space-y-4 rounded-card p-4 sm:p-5',
        surface === 'glass' ? glassPanelClass : 'border border-border bg-surface shadow-sm',
      )}
    >
      <figcaption>
        <h3 id={titleId} className="font-semibold text-text">
          {title}
        </h3>
        {description ? <p className="mt-1 text-sm text-text-muted">{description}</p> : null}
      </figcaption>
      {data.state === 'loading' ? (
        <p role="status" className="py-8 text-sm text-text-muted">
          {labels.loading}
        </p>
      ) : data.state === 'error' ? (
        <InlineAlert
          title={data.message}
          tone="error"
          action={
            data.onRetry ? (
              <Button variant="outline" onClick={data.onRetry}>
                {labels.retry}
              </Button>
            ) : undefined
          }
        />
      ) : observations.length === 0 ? (
        <p className="py-8 text-sm text-text-muted">
          {data.state === 'empty' ? data.message : labels.empty}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-4 text-xs text-text-muted">
            <span>┄ {labels.ideal}</span>
            <span className="text-primary-foreground">━ {labels.actual}</span>
            <span>{unit}</span>
          </div>
          <div dir="ltr" className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <div
              aria-hidden="true"
              className="flex h-48 flex-col justify-between text-end text-xs text-text-muted"
            >
              {[4, 3, 2, 1, 0].map((tick) => (
                <span key={tick}>{number.format((ceiling * tick) / 4)}</span>
              ))}
            </div>
            <div className="min-w-0">
              <svg
                viewBox="-2 -3 104 106"
                preserveAspectRatio="none"
                role="img"
                aria-label={title + '. ' + labels.table}
                className="h-48 w-full overflow-visible"
              >
                {[0, 25, 50, 75, 100].map((tick) => (
                  <line
                    key={tick}
                    x1="0"
                    x2="100"
                    y1={tick}
                    y2={tick}
                    className="stroke-border"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {(['ideal', 'actual'] as const).flatMap((series) =>
                  segments(series).map((segment, index) => (
                    <polyline
                      key={series + index}
                      points={segment.join(' ')}
                      fill="none"
                      className={
                        series === 'ideal' ? 'stroke-text-muted' : 'stroke-primary-foreground'
                      }
                      strokeWidth="2"
                      strokeDasharray={series === 'ideal' ? '6 5' : undefined}
                      vectorEffect="non-scaling-stroke"
                    />
                  )),
                )}
                {observations.map((point, index) =>
                  valid(point.actual) && point.actual !== null ? (
                    <line
                      key={point.id}
                      x1={x(index)}
                      x2={x(index)}
                      y1={y(point.actual)}
                      y2={y(point.actual)}
                      strokeWidth="6"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      className="stroke-primary-foreground"
                      onPointerEnter={() => setSelected(point.id)}
                    />
                  ) : null,
                )}
                {active ? (
                  <line
                    x1={x(observations.indexOf(active))}
                    x2={x(observations.indexOf(active))}
                    y1="0"
                    y2="100"
                    className="stroke-primary-foreground"
                    strokeDasharray="2 4"
                    vectorEffect="non-scaling-stroke"
                  />
                ) : null}
              </svg>
              <div
                aria-hidden="true"
                className="mt-2 flex justify-between gap-2 text-xs text-text-muted"
              >
                <span>{observations[0]?.label}</span>
                {observations.length > 2 ? (
                  <span>{observations[Math.floor((observations.length - 1) / 2)]?.label}</span>
                ) : null}
                <span>{observations.length > 1 ? observations.at(-1)?.label : ''}</span>
              </div>
            </div>
          </div>
          <div
            ref={inspectors}
            role="group"
            aria-label={labels.observation}
            className="flex flex-wrap gap-2"
            onKeyDown={(event) => {
              const buttons = [
                ...(inspectors.current?.querySelectorAll<HTMLButtonElement>('button') ?? []),
              ];
              const index = buttons.findIndex((button) => button === document.activeElement);
              let next: number | undefined;
              const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
              if (event.key === 'ArrowRight')
                next = (index + (rtl ? -1 : 1) + buttons.length) % buttons.length;
              if (event.key === 'ArrowLeft')
                next = (index + (rtl ? 1 : -1) + buttons.length) % buttons.length;
              if (event.key === 'Home') next = 0;
              if (event.key === 'End') next = buttons.length - 1;
              if (next !== undefined) {
                event.preventDefault();
                buttons[next]?.focus();
                buttons[next]?.click();
              }
            }}
          >
            {observations.map((point) => (
              <button
                key={point.id}
                type="button"
                aria-pressed={active?.id === point.id}
                tabIndex={active?.id === point.id ? 0 : -1}
                onClick={() => setSelected(point.id)}
                className={cn(
                  'min-h-8 rounded-control border px-2 text-xs',
                  active?.id === point.id
                    ? 'border-primary bg-primary-soft text-primary-foreground'
                    : 'border-border text-text-muted',
                )}
              >
                {point.label}
              </button>
            ))}
          </div>
          <p role="status" aria-live="polite" className="text-sm text-text">
            {active?.label}: {labels.ideal} {format(active?.ideal ?? null)} · {labels.actual}{' '}
            {format(active?.actual ?? null)} ({unit})
          </p>
          <details className="text-sm text-text-muted">
            <summary className="cursor-pointer text-primary-foreground">{labels.table}</summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-start text-xs">
                <caption className="sr-only">
                  {title} ({unit})
                </caption>
                <thead>
                  <tr>
                    {[labels.observation, labels.ideal, labels.actual].map((label) => (
                      <th
                        key={label}
                        scope="col"
                        className="border-b border-border px-2 py-2 text-start font-medium"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {observations.map((point) => (
                    <tr key={point.id}>
                      <th
                        scope="row"
                        className="border-b border-border px-2 py-2 text-start font-medium"
                      >
                        {point.label}
                      </th>
                      <td className="border-b border-border px-2 py-2">{format(point.ideal)}</td>
                      <td className="border-b border-border px-2 py-2">{format(point.actual)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </figure>
  );
}
