import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { TaskDueDateField } from './TaskDueDateField';

test('correcting an invalid date to its saved value clears the error and avoids a redundant write', () => {
  const change = vi.fn();
  const value = '2026-11-12T00:15:00+03:30';
  render(<TaskDueDateField value={value} readOnly={false} locale="fa" onChange={change} />);
  const field = screen.getByLabelText('تاریخ و زمان مهلت');
  fireEvent.change(field, { target: { value: '2026-11-12' } });
  fireEvent.blur(field);
  expect(field).toHaveAttribute('aria-invalid', 'true');
  expect(field).toHaveValue('2026-11-12');
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
  expect(field).not.toHaveAttribute('aria-invalid', 'true');
  expect(change).not.toHaveBeenCalled();
});
