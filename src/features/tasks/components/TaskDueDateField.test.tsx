import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { TaskDueDateField } from './TaskDueDateField';
const saved = '2026-11-12T00:15:31.123456+03:30';

test('the kit calendar edits civil days without shifting or truncating the source-offset time', async () => {
  const change = vi.fn();
  render(<TaskDueDateField value={saved} locale="en" onChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: 'Due date-time' }));
  expect(screen.getByRole('grid')).toHaveAccessibleName('November 2026');
  expect(screen.getByLabelText('Due time')).toHaveValue('00:15');
  fireEvent.click(screen.getByRole('button', { name: 'Friday, November 13, 2026' }));
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  await waitFor(() => expect(change).toHaveBeenCalledWith('2026-11-13T00:15:31.123456+03:30'));
});
test('cancel discards time edits and unchanged apply performs no write', async () => {
  const change = vi.fn();
  render(<TaskDueDateField value={saved} locale="en" onChange={change} />);
  const trigger = screen.getByRole('button', { name: 'Due date-time' });
  fireEvent.click(trigger);
  fireEvent.change(screen.getByLabelText('Due time'), { target: { value: '14:30' } });
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  expect(screen.getByLabelText('Due time')).toHaveValue('00:15');
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(change).not.toHaveBeenCalled();
});
test('an empty deadline requires a time and clearing it performs no redundant write', async () => {
  const change = vi.fn();
  render(<TaskDueDateField value={null} locale="en" onChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: 'Due date-time' }));
  expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(change).not.toHaveBeenCalled();
});
test('a denied save keeps the calendar and time draft for retry', async () => {
  const change = vi
    .fn()
    .mockRejectedValueOnce(new Error('Permission changed'))
    .mockResolvedValue(undefined);
  render(<TaskDueDateField value={saved} locale="en" onChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: 'Due date-time' }));
  fireEvent.change(screen.getByLabelText('Due time'), { target: { value: '14:30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Permission changed');
  expect(screen.getByLabelText('Due time')).toHaveValue('14:30');
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(change).toHaveBeenLastCalledWith('2026-11-12T14:30:00+03:30');
});
test('read-only permissions disable the date trigger; Persian labels retain Gregorian date semantics', async () => {
  const change = vi.fn();
  const props = { value: saved, locale: 'fa' as const, onChange: change };
  const { rerender } = render(<TaskDueDateField {...props} readOnly />);
  expect(screen.getByRole('button', { name: 'تاریخ و زمان مهلت' })).toBeDisabled();
  rerender(<TaskDueDateField {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'تاریخ و زمان مهلت' }));
  expect(screen.getByRole('grid')).toHaveAccessibleName(/نوامبر/);
  fireEvent.click(screen.getByRole('button', { name: 'پاک کردن' }));
  await waitFor(() => expect(change).toHaveBeenCalledWith(null));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});
