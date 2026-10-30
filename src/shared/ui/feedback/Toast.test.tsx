import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ToastProvider } from './Toast';
import { useToast } from './toast-context';
import type { ToastInput } from './toast-types';

afterEach(() => vi.useRealTimers());
function Trigger({ input }: { input: ToastInput }) {
  const { push } = useToast();
  return <button onClick={() => push(input)}>Notify</button>;
}
test('action toasts remain available until acted on or dismissed', () => {
  vi.useFakeTimers();
  const action = vi.fn();
  render(
    <ToastProvider>
      <Trigger input={{ title: 'Undo available', action: { label: 'Undo', onClick: action } }} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
  act(() => vi.advanceTimersByTime(60_000));
  expect(screen.getByText('Undo available')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(action).toHaveBeenCalledOnce();
  expect(screen.queryByText('Undo available')).not.toBeInTheDocument();
});
test('timed toasts pause while hovered or focused and resume with a full duration', () => {
  vi.useFakeTimers();
  render(
    <ToastProvider>
      <Trigger input={{ title: 'Timed notification', durationMs: 1000 }} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
  const toast = screen.getByRole('status');
  fireEvent.mouseEnter(toast);
  fireEvent.focus(screen.getByRole('button', { name: 'Dismiss notification' }));
  fireEvent.mouseLeave(toast);
  act(() => vi.advanceTimersByTime(2000));
  expect(toast).toBeVisible();
  fireEvent.blur(screen.getByRole('button', { name: 'Dismiss notification' }));
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.queryByText('Timed notification')).not.toBeInTheDocument();
});
