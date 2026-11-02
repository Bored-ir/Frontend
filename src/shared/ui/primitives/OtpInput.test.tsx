import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { OtpInput } from './OtpInput';

test('renders six digit cells by default', () => {
  render(<OtpInput value="" onChange={vi.fn()} />);
  expect(screen.getAllByLabelText(/Digit \d of 6/)).toHaveLength(6);
});
