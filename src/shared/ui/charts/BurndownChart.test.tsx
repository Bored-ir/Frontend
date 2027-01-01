import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { BurndownChart, type BurndownObservation } from './BurndownChart';

const observations: BurndownObservation[] = [
  { id: 'a', label: 'Day 1', ideal: 10, actual: 10 },
  { id: 'b', label: 'Day 2', ideal: 5, actual: null },
  { id: 'c', label: 'Day 3', ideal: 0, actual: 0 },
];
test('chart preserves missing values and exposes keyboard inspection and source data', () => {
  render(
    <BurndownChart title="Example chart" unit="points" data={{ state: 'ready', observations }} />,
  );
  const first = screen.getByRole('button', { name: 'Day 1' });
  first.focus();
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(screen.getByRole('button', { name: 'Day 2' })).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent('Actual Not observed');
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'End' });
  expect(screen.getByRole('status')).toHaveTextContent('Actual 0');
  fireEvent.click(screen.getByText('View source data', { selector: 'summary' }));
  const rows = within(screen.getByRole('table')).getAllByRole('row');
  expect(rows[2]).toHaveTextContent('Not observed');
  expect(rows[3]).toHaveTextContent('0');
  // A missing actual splits the plotted series; it must not bridge Day 1 to Day 3.
  const actualSegments = document.querySelectorAll('polyline:not([stroke-dasharray])');
  expect(actualSegments).toHaveLength(2);
  expect(screen.queryByText('Estimated', { exact: true })).not.toBeInTheDocument();
  expect(within(screen.getByRole('table')).getAllByRole('columnheader')).toHaveLength(3);
});

test('estimated values scale the chart and appear in the legend, inspection and source table', () => {
  const { container } = render(
    <BurndownChart
      title="Three series"
      unit="points"
      data={{
        state: 'ready',
        observations: [
          { id: 'a', label: 'Day 1', ideal: 10, actual: 10, estimated: 16 },
          { id: 'b', label: 'Day 2', ideal: 5, actual: null, estimated: 8 },
          { id: 'c', label: 'Day 3', ideal: 0, actual: 0, estimated: null },
          { id: 'd', label: 'Day 4', ideal: 0, actual: null, estimated: 0 },
        ],
      }}
    />,
  );
  expect(screen.getByText('Estimated', { exact: true, selector: 'span' })).toBeVisible();
  expect(screen.getByText('16', { exact: true, selector: 'span' })).toBeVisible();
  const estimated = container.querySelector('[data-series="estimated"]');
  const segments = estimated?.querySelectorAll('polyline');
  expect(segments).toHaveLength(2);
  expect(segments?.[0]).toHaveAttribute('stroke-dasharray', '2 5');
  expect(segments?.[0]?.getAttribute('points')).toMatch(/^0,0 /);
  const markers = estimated?.querySelectorAll('line');
  expect(markers).toHaveLength(3);
  const second = markers?.[1];
  if (!second) throw new Error('Expected an estimated marker where actual is missing');
  fireEvent.pointerEnter(second);
  expect(screen.getByRole('status')).toHaveTextContent(
    'Day 2: Ideal 5 · Actual Not observed · Estimated 8',
  );
  screen.getByRole('button', { name: 'Day 2' }).focus();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'End' });
  expect(screen.getByRole('status')).toHaveTextContent('Estimated 0');
  fireEvent.click(screen.getByText('View source data', { selector: 'summary' }));
  const table = screen.getByRole('table');
  expect(
    within(table)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent),
  ).toEqual(['Observation', 'Ideal', 'Actual', 'Estimated']);
  expect(within(table).getByRole('row', { name: 'Day 3 0 0 Not observed' })).toBeVisible();
  expect(within(table).getByRole('row', { name: 'Day 4 0 Not observed 0' })).toBeVisible();
});

test('missing and invalid estimates remain gaps instead of zero or fabricated observations', () => {
  const { container } = render(
    <BurndownChart
      title="Missing estimates"
      unit="points"
      data={{
        state: 'ready',
        observations: [
          { id: 'start', label: 'Start', ideal: 8, actual: 8, estimated: 16 },
          { id: 'omitted', label: 'Omitted', ideal: 7, actual: null },
          { id: 'null', label: 'Null', ideal: 6, actual: null, estimated: null },
          { id: 'nan', label: 'NaN', ideal: 5, actual: null, estimated: Number.NaN },
          { id: 'infinite', label: 'Infinite', ideal: 4, actual: null, estimated: Infinity },
          { id: 'negative', label: 'Negative', ideal: 2, actual: null, estimated: -1 },
          { id: 'end', label: 'End', ideal: 0, actual: null, estimated: 0 },
        ],
      }}
    />,
  );
  expect(container.querySelectorAll('[data-series="estimated"] polyline')).toHaveLength(2);
  expect(container.querySelectorAll('[data-series="estimated"] line')).toHaveLength(2);
  expect(screen.getByText('16', { exact: true, selector: 'span' })).toBeVisible();
  for (const label of ['Omitted', 'Null', 'NaN', 'Infinite', 'Negative']) {
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(screen.getByRole('status')).toHaveTextContent('Estimated Not observed');
  }
  fireEvent.click(screen.getByText('View source data', { selector: 'summary' }));
  const rows = within(screen.getByRole('table')).getAllByRole('row');
  for (const row of rows.slice(2, -1)) {
    expect(within(row).getAllByRole('cell').at(-1)).toHaveTextContent('Not observed');
  }
  expect(
    within(rows.at(-1) ?? document.body)
      .getAllByRole('cell')
      .at(-1),
  ).toHaveTextContent('0');
});

test('a page can localize labels partially, style its chart and replace data without a provider', () => {
  const props = {
    title: 'نمودار اسپرینت',
    unit: 'امتیاز',
    locale: 'fa-IR',
    surface: 'glass' as const,
    className: 'col-span-2',
    labels: { estimated: 'برآوردی' },
  };
  const data = {
    state: 'ready',
    observations: [
      { id: 'a', label: 'روز اول', ideal: 12, actual: null, estimated: 10 },
      { id: 'b', label: 'روز دوم', ideal: 0, actual: null, estimated: 0 },
    ],
  } as const;
  const { rerender } = render(
    <div dir="rtl">
      <BurndownChart {...props} data={data} />
    </div>,
  );
  expect(screen.getByRole('figure')).toHaveClass('col-span-2');
  expect(screen.getByRole('status')).toHaveTextContent('برآوردی ۱۰');
  expect(screen.getByRole('status')).toHaveTextContent('Actual Not observed');
  const first = screen.getByRole('button', { name: 'روز اول' });
  first.focus();
  fireEvent.keyDown(first, { key: 'ArrowLeft' });
  expect(screen.getByRole('button', { name: 'روز دوم' })).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent('برآوردی ۰');
  expect(screen.getByRole('img').parentElement?.parentElement).toHaveAttribute('dir', 'ltr');
  rerender(
    <BurndownChart
      {...props}
      data={{
        state: 'ready',
        observations: [
          { id: 'missing', label: 'روز بعد', ideal: 0, actual: null, estimated: null },
        ],
      }}
    />,
  );
  expect(screen.getByText('برآوردی', { exact: true, selector: 'span' })).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('برآوردی Not observed');
  rerender(<BurndownChart {...props} data={{ state: 'ready', observations }} />);
  expect(screen.queryByText('برآوردی', { exact: true })).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Day 1');
});
test('chart separates loading, empty and retryable errors and handles replacement data', () => {
  const retry = vi.fn();
  const props = { title: 'Example chart', unit: 'points' };
  const { rerender } = render(<BurndownChart {...props} data={{ state: 'loading' }} />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  rerender(<BurndownChart {...props} data={{ state: 'empty', message: 'No history available' }} />);
  expect(screen.getByText('No history available')).toBeVisible();
  expect(screen.getByRole('img')).toBeVisible();
  expect(screen.getAllByText('Ideal', { exact: true }).length).toBeGreaterThan(0);
  rerender(
    <BurndownChart {...props} data={{ state: 'error', message: 'Unavailable', onRetry: retry }} />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(retry).toHaveBeenCalledOnce();
  rerender(<BurndownChart {...props} data={{ state: 'ready', observations }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Day 3' }));
  rerender(
    <BurndownChart
      {...props}
      data={{
        state: 'ready',
        observations: [{ id: 'new', label: 'Replacement', ideal: 4, actual: null }],
      }}
    />,
  );
  expect(screen.getByRole('status')).toHaveTextContent('Replacement');
});

test('empty chart can keep its date axis without showing an empty-state message', () => {
  render(
    <BurndownChart
      title="Empty sprint"
      unit="points"
      data={{ state: 'empty', message: 'No reports match the active filters.' }}
      axisLabels={['Jan 1, 2027', 'Jan 4, 2027', 'Jan 7, 2027']}
      showEmptyMessage={false}
    />,
  );
  expect(screen.getByRole('img')).toBeVisible();
  expect(screen.getByText('Jan 1, 2027')).toBeVisible();
  expect(screen.getByText('Jan 4, 2027')).toBeVisible();
  expect(screen.getByText('Jan 7, 2027')).toBeVisible();
  expect(screen.queryByText('No reports match the active filters.')).not.toBeInTheDocument();
});

test('reported effort renders only configured series in the plot, inspection and source data', () => {
  const { container } = render(
    <BurndownChart
      title="Reported daily effort"
      unit="reported story points"
      compactInteraction
      series={['estimated', 'actual']}
      labels={{ actual: 'Done' }}
      data={{
        state: 'ready',
        observations: [
          { id: 'day1', label: 'Day 1', ideal: 99, actual: 0, estimated: 5 },
          { id: 'day2', label: 'Day 2', ideal: 99, actual: null, estimated: null },
        ],
      }}
    />,
  );
  expect(container.querySelector('[data-series="ideal"]')).toBeNull();
  const first = screen.getByRole('button', { name: /^Day 1\./ });
  act(() => first.focus());
  expect(screen.getByRole('status')).toHaveTextContent('Estimated 5 · Done 0');
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(screen.getByRole('status')).toHaveTextContent(
    'Estimated Not observed · Done Not observed',
  );
  fireEvent.click(screen.getByRole('button', { name: 'View source data' }));
  expect(screen.getByRole('button', { name: 'Hide source data' })).toBeVisible();
  expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
    'Observation',
    'Estimated',
    'Done',
  ]);
});
