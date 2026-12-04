import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { AppErrorBoundary } from './AppErrorBoundary';

function Page({ fail }: { fail: boolean }) {
  if (fail) throw new Error('Sensitive request content must not reach the fallback.');
  return <h1>Page recovered</h1>;
}

test('focuses safe recovery UI and only recovers when the child can render', () => {
  const onCaughtError = vi.fn();
  const view = render(
    <AppErrorBoundary locale="en">
      <Page fail />
    </AppErrorBoundary>,
    { onCaughtError },
  );

  const heading = screen.getByRole('heading', { name: 'This page could not be displayed' });
  expect(heading).toHaveFocus();
  expect(screen.queryByText(/Sensitive request/)).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/login');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByRole('heading', { name: 'This page could not be displayed' })).toHaveFocus();

  view.rerender(
    <AppErrorBoundary locale="en">
      <Page fail={false} />
    </AppErrorBoundary>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByRole('heading', { name: 'Page recovered' })).toBeVisible();
});

test('provides a Persian RTL recovery state', () => {
  render(
    <AppErrorBoundary>
      <Page fail />
    </AppErrorBoundary>,
    { onCaughtError: vi.fn() },
  );
  expect(screen.getByRole('main')).toHaveAttribute('lang', 'fa');
  expect(screen.getByRole('main')).toHaveAttribute('dir', 'rtl');
  expect(screen.getByRole('button', { name: 'تلاش دوباره' })).toBeVisible();
});
