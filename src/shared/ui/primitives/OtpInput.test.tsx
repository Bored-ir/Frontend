import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { OtpInput } from './OtpInput';

test('renders six digit cells by default', () => {
  render(<OtpInput value="" onChange={vi.fn()} />);
  expect(screen.getAllByLabelText(/Digit \d of 6/)).toHaveLength(6);
});

test('shows Persian numerals in fa mode while emitting ASCII values', () => {
  const onChange = vi.fn();
  const { rerender } = render(<OtpInput value="" onChange={onChange} language="fa" />);
  fireEvent.change(screen.getByLabelText('Digit 1 of 6'), { target: { value: '۴' } });
  expect(onChange).toHaveBeenCalledWith('4');
  rerender(<OtpInput value="4" onChange={onChange} language="fa" />);
  expect(screen.getByLabelText('Digit 1 of 6')).toHaveValue('۴');
});
