import { fireEvent, render, screen, within } from '@testing-library/react';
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
});
test('chart separates loading, empty and retryable errors and handles replacement data', () => {
  const retry = vi.fn();
  const props = { title: 'Example chart', unit: 'points' };
  const { rerender } = render(<BurndownChart {...props} data={{ state: 'loading' }} />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  rerender(<BurndownChart {...props} data={{ state: 'empty', message: 'No history available' }} />);
  expect(screen.getByText('No history available')).toBeVisible();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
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
