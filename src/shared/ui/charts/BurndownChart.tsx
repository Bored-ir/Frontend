import { useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';
import { InlineAlert } from '../feedback/InlineAlert';
import { Button } from '../primitives/Button';

export type BurndownObservation = {
  id: string;
  label: string;
  axisLabel?: string;
  ideal: number | null;
  actual: number | null;
  estimated?: number | null;
  actualCompleted?: number | null;
  actualRemaining?: number | null;
  estimatedCompleted?: number | null;
  estimatedRemaining?: number | null;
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
  className?: string;
  compactInteraction?: boolean;
  series?: readonly BurndownSeries[];
  todayId?: string;
  locale?: string;
  axisLabels?: readonly string[];
  showEmptyMessage?: boolean;
  labels?: Partial<{
    ideal: string;
    actual: string;
    estimated: string;
    missing: string;
    table: string;
    tableHide: string;
    observation: string;
    loading: string;
    empty: string;
    retry: string;
    today: string;
    pointsDone: string;
    pointsLeft: string;
  }>;
};
const defaultLabels = {
  ideal: 'Ideal',
  actual: 'Actual',
  estimated: 'Estimated',
  missing: 'Not observed',
  table: 'View source data',
  tableHide: 'Hide source data',
  observation: 'Observation',
  loading: 'Loading observations…',
  empty: 'No observations yet.',
  retry: 'Retry',
  today: 'Today',
  pointsDone: 'points done',
  pointsLeft: 'points left',
};
type BurndownSeries = 'ideal' | 'actual' | 'estimated';
type SeriesStyle = { className: string; dash: string | undefined; color?: string };
const seriesStyles: Record<BurndownSeries, SeriesStyle> = {
  ideal: { className: 'text-text-muted stroke-text-muted', dash: '6 5', color: '#6C6057' },
  actual: { className: 'text-primary-foreground stroke-primary-foreground', dash: undefined },
  estimated: {
    className: 'text-text-muted stroke-text-muted',
    dash: '2 5',
    color: '#F4B8BB',
  },
};
const valid = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function niceTickStep(rawStep: number) {
  const safeStep = rawStep > 0 ? rawStep : 1;
  const magnitude = 10 ** Math.floor(Math.log10(safeStep));
  const normalized = safeStep / magnitude;
  const niceNormalized =
    normalized <= 1
      ? 1
      : normalized <= 2
        ? 2
        : normalized <= 2.5
          ? 2.5
          : normalized <= 4
            ? 4
            : normalized <= 5
              ? 5
              : 10;
  return niceNormalized * magnitude;
}

export function BurndownChart({
  title,
  description,
  unit,
  data,
  surface = 'solid',
  className,
  compactInteraction = false,
  series: configuredSeries,
  todayId,
  locale = 'en',
  axisLabels,
  showEmptyMessage = true,
  labels: labelOverrides,
}: BurndownChartProps) {
  const titleId = useId();
  const tableId = useId();
  const [tableOpen, setTableOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const inspectors = useRef<HTMLDivElement>(null);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const labels = { ...defaultLabels, ...labelOverrides };
  const observations = data.state === 'ready' ? data.observations : [];
  const defaultSeries: BurndownSeries[] = observations.some(
    (point) => point.estimated !== undefined,
  )
    ? ['ideal', 'actual', 'estimated']
    : ['ideal', 'actual'];
  const series = configuredSeries ?? defaultSeries;
  const tableInHeader = compactInteraction && Boolean(configuredSeries);
  const seriesColor = (key: BurndownSeries) =>
    configuredSeries
      ? key === 'estimated'
        ? '#F4B8BB'
        : 'currentColor'
      : (seriesStyles[key].color ?? 'currentColor');
  const columns: ('observation' | BurndownSeries)[] = ['observation', ...series];
  const observationValues = (point: BurndownObservation | undefined) =>
    series.map((key) => labels[key] + ' ' + format(point?.[key])).join(' · ');
  const active =
    observations.find((point) => point.id === selected) ??
    (compactInteraction && !configuredSeries ? undefined : observations[0]);
  const tooltipPoint = observations.find((point) => point.id === selected);
  const axisLabel = (point: BurndownObservation | undefined) => point?.axisLabel ?? point?.label;
  const emptyAxisLabels = axisLabels ?? [];
  const displayedAxisLabels = observations.length ? observations.map(axisLabel) : emptyAxisLabels;
  const highlighted = compactInteraction ? tooltipPoint : active;
  const format = (value: number | null | undefined) =>
    valid(value) ? number.format(value) : labels.missing;
  const dataMaximum = Math.max(
    0,
    ...observations.flatMap((point) => series.map((key) => point[key])).filter(valid),
  );
  const tickStep = niceTickStep(dataMaximum / 4);
  const ceiling = Math.max(tickStep, Math.ceil(dataMaximum / tickStep) * tickStep);
  const axisTicks = Array.from(
    { length: Math.round(ceiling / tickStep) + 1 },
    (_, index) => ceiling - index * tickStep,
  );
  const x = (index: number) =>
    observations.length < 2 ? 50 : (index / (observations.length - 1)) * 100;
  const y = (value: number) => 100 - (value / ceiling) * 100;
  const inspectionValue = (point: BurndownObservation) =>
    valid(point.actual)
      ? point.actual
      : valid(point.estimated)
        ? point.estimated
        : valid(point.ideal)
          ? point.ideal
          : 0;
  const tooltipValue =
    tooltipPoint && configuredSeries
      ? series.map((key) => tooltipPoint[key]).find(valid)
      : tooltipPoint
        ? inspectionValue(tooltipPoint)
        : undefined;
  const tooltipY = tooltipValue === undefined ? 50 : y(tooltipValue);
  const tooltipBelow = tooltipY < 35;
  const tooltipTop = Math.max(5, Math.min(95, tooltipY + (tooltipBelow ? 4 : -4)));
  function segments(series: BurndownSeries) {
    const result: string[][] = [];
    let run: string[] = [];
    observations.forEach((point, index) => {
      const value = point[series];
      if (valid(value)) run.push(x(index) + ',' + y(value));
      else if (run.length) {
        result.push(run);
        run = [];
      }
    });
    if (run.length) result.push(run);
    return result;
  }
  function renderTable() {
    return (
      <div id={tableId} className="mt-3 overflow-x-auto">
        <table className="w-full text-start text-xs">
          <caption className="sr-only">
            {title} ({unit})
          </caption>
          <thead>
            <tr>
              {columns.map((key) => (
                <th
                  key={key}
                  scope="col"
                  className="border-b border-border px-2 py-2 text-start font-medium"
                >
                  {labels[key]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {observations.map((point) => (
              <tr key={point.id}>
                <th scope="row" className="border-b border-border px-2 py-2 text-start font-medium">
                  {point.label}
                </th>
                {series.map((key) => (
                  <td key={key} className="border-b border-border px-2 py-2">
                    {format(point[key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <figure
      aria-labelledby={titleId}
      className={cn(
        'min-w-0 space-y-3 rounded-card p-4 sm:p-5',
        surface === 'glass' ? glassPanelClass : 'border border-border bg-surface shadow-sm',
        className,
      )}
    >
      <figcaption>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h3 id={titleId} className="font-semibold text-text">
            {title}
          </h3>
          {tableInHeader && (
            <Button
              size="sm"
              variant="ghost"
              className="text-primary-foreground"
              aria-expanded={tableOpen}
              aria-controls={tableOpen ? tableId : undefined}
              onClick={() => setTableOpen(!tableOpen)}
            >
              {tableOpen ? labels.tableHide : labels.table}
            </Button>
          )}
        </div>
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
      ) : (
        <>
          <div
            className={cn(
              compactInteraction
                ? 'space-y-4 rounded-card border border-border bg-surface p-3 shadow-sm sm:p-4'
                : 'space-y-4',
              compactInteraction && 'burndown-chart-solid-surface',
            )}
          >
            <div className="flex flex-wrap gap-4 text-xs text-text-muted">
              {series.map((key) => (
                <span
                  key={key}
                  className={cn('inline-flex items-center gap-2', seriesStyles[key].className)}
                  style={key === 'estimated' ? { color: seriesColor(key) } : undefined}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 8" className="h-2 w-6 shrink-0">
                    <line
                      x1="1"
                      x2="23"
                      y1="4"
                      y2="4"
                      strokeWidth="2"
                      strokeDasharray={seriesStyles[key].dash}
                      stroke={seriesColor(key)}
                    />
                  </svg>
                  {labels[key]}
                </span>
              ))}
            </div>
            <div dir="ltr" className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <div
                aria-hidden="true"
                className="flex h-56 flex-col justify-between text-end text-xs text-text-muted"
              >
                {axisTicks.map((tick) => (
                  <span key={tick}>{number.format(tick)}</span>
                ))}
              </div>
              <div className="relative min-w-0">
                <svg
                  viewBox="-2 -3 104 106"
                  preserveAspectRatio="none"
                  role={compactInteraction ? 'group' : 'img'}
                  aria-label={
                    compactInteraction
                      ? `${title}. ${labels.observation}`
                      : `${title}. ${labels.table}`
                  }
                  className="h-56 w-full overflow-visible"
                  onPointerLeave={(event) => {
                    if (compactInteraction && event.pointerType === 'mouse') setSelected(null);
                  }}
                  onKeyDown={(event) => {
                    if (!compactInteraction) return;
                    if (event.key === 'Escape') {
                      setSelected(null);
                      return;
                    }
                    const targets = [
                      ...event.currentTarget.querySelectorAll<SVGRectElement>(
                        'rect[data-inspection-region]',
                      ),
                    ];
                    const index = targets.findIndex((target) => target === document.activeElement);
                    let next: number | undefined;
                    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
                    if (event.key === 'ArrowRight')
                      next = Math.min(targets.length - 1, Math.max(0, index + (rtl ? -1 : 1)));
                    if (event.key === 'ArrowLeft')
                      next = Math.min(targets.length - 1, Math.max(0, index + (rtl ? 1 : -1)));
                    if (event.key === 'Home') next = 0;
                    if (event.key === 'End') next = targets.length - 1;
                    if (next !== undefined) {
                      event.preventDefault();
                      targets[next]?.focus();
                    }
                  }}
                >
                  {axisTicks.map((tick) => {
                    const tickY = y(tick);
                    return (
                      <line
                        key={tick}
                        x1="0"
                        x2="100"
                        y1={tickY}
                        y2={tickY}
                        className="stroke-border"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                      />
                    );
                  })}
                  {series.map((key) => (
                    <g key={key} data-series={key} className={seriesStyles[key].className}>
                      {segments(key).map((segment, index) => (
                        <polyline
                          key={index}
                          points={segment.join(' ')}
                          fill="none"
                          strokeWidth="2"
                          strokeDasharray={seriesStyles[key].dash}
                          stroke={seriesColor(key)}
                          vectorEffect="non-scaling-stroke"
                        />
                      ))}
                      {observations.map((point, index) =>
                        valid(point[key]) ? (
                          <line
                            key={point.id}
                            x1={x(index)}
                            x2={x(index)}
                            y1={y(point[key])}
                            y2={y(point[key])}
                            strokeWidth="6"
                            strokeLinecap="round"
                            stroke={seriesColor(key)}
                            vectorEffect="non-scaling-stroke"
                            onPointerEnter={() => setSelected(point.id)}
                          />
                        ) : null,
                      )}
                    </g>
                  ))}
                  {highlighted ? (
                    <line
                      x1={x(observations.indexOf(highlighted))}
                      x2={x(observations.indexOf(highlighted))}
                      y1="0"
                      y2="100"
                      className="stroke-primary-foreground"
                      strokeDasharray="2 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null}
                  {compactInteraction
                    ? observations.map((point, index) => {
                        const left = index === 0 ? 0 : (x(index - 1) + x(index)) / 2;
                        const right =
                          index === observations.length - 1 ? 100 : (x(index) + x(index + 1)) / 2;
                        return (
                          <rect
                            key={`inspect-${point.id}`}
                            data-inspection-region
                            x={left}
                            y="0"
                            width={right - left}
                            height="100"
                            fill="transparent"
                            pointerEvents="all"
                            role="button"
                            className="focus-visible:stroke-primary"
                            aria-label={
                              configuredSeries
                                ? `${point.label}. ${observationValues(point)}`
                                : `${point.label}. ${labels.actual}: ${format(point.actualCompleted)} ${labels.pointsDone}; ${format(point.actualRemaining)} ${labels.pointsLeft}`
                            }
                            tabIndex={active?.id === point.id ? 0 : -1}
                            onPointerEnter={() => setSelected(point.id)}
                            onFocus={() => setSelected(point.id)}
                            onBlur={() => setSelected(null)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                setSelected(point.id);
                              }
                            }}
                            onClick={() => setSelected(point.id)}
                          />
                        );
                      })
                    : null}
                </svg>
                {compactInteraction && tooltipPoint ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="pointer-events-none absolute z-10 w-52 max-w-full rounded-control border border-border bg-surface-2 px-3 py-2 text-center shadow-md"
                    dir={locale === 'fa' ? 'rtl' : 'ltr'}
                    style={{
                      left: `clamp(6.5rem, ${x(observations.indexOf(tooltipPoint))}%, calc(100% - 6.5rem))`,
                      top: `${tooltipTop}%`,
                      transform: tooltipBelow
                        ? 'translate(-50%, 0.75rem)'
                        : 'translate(-50%, calc(-100% - 0.75rem))',
                    }}
                  >
                    <p className="text-xs font-semibold text-text">
                      {tooltipPoint.label}
                      {tooltipPoint.id === todayId ? ` (${labels.today})` : ''}
                    </p>
                    {configuredSeries ? (
                      <p className="mt-1 text-xs text-text-muted">
                        {observationValues(tooltipPoint)}
                      </p>
                    ) : (
                      <>
                        <p className="mt-1 text-xs text-text-muted">
                          {format(tooltipPoint.actualCompleted)} {labels.pointsDone}
                        </p>
                        <p className="text-xs text-text-muted">
                          {format(tooltipPoint.actualRemaining)} {labels.pointsLeft}
                        </p>
                      </>
                    )}
                  </div>
                ) : null}
                <div
                  aria-hidden="true"
                  className="mt-2 flex justify-between gap-2 text-xs text-text-muted"
                >
                  <bdi>{displayedAxisLabels[0] ?? ''}</bdi>
                  {displayedAxisLabels.length > 2 ? (
                    <bdi>
                      {displayedAxisLabels[Math.floor((displayedAxisLabels.length - 1) / 2)]}
                    </bdi>
                  ) : null}
                  <bdi>
                    {displayedAxisLabels.length > 1
                      ? displayedAxisLabels[displayedAxisLabels.length - 1]
                      : ''}
                  </bdi>
                </div>
              </div>
            </div>
          </div>
          {!compactInteraction ? (
            <>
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
                      'min-h-8 rounded-control border px-2 text-xs focus-visible:shadow-focus',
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
                {active?.label}: {observationValues(active)} ({unit})
              </p>
            </>
          ) : null}
          {observations.length === 0 && showEmptyMessage ? (
            <p role="status" className="py-4 text-sm text-text-muted">
              {data.state === 'empty' ? data.message : labels.empty}
            </p>
          ) : null}
          {tableInHeader && tableOpen && renderTable()}
          {!compactInteraction && (
            <details className="text-sm text-text-muted">
              <summary className="w-fit cursor-pointer rounded-control py-1 text-primary-foreground focus-visible:shadow-focus">
                {labels.table}
              </summary>
              {renderTable()}
            </details>
          )}
        </>
      )}
    </figure>
  );
}
