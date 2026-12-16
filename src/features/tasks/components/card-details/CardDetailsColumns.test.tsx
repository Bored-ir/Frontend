import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { CardDetailsColumns } from './CardDetailsColumns';

test('the details separator grows the details column from the keyboard', () => {
  render(
    <CardDetailsColumns
      resizeLabel="Resize details and comments"
      main={<p>Details</p>}
      side={<p>Comments</p>}
    />,
  );
  const separator = screen.getByRole('separator', { name: 'Resize details and comments' });
  expect(separator).toHaveAttribute('aria-valuenow', '62');
  fireEvent.keyDown(separator, { key: 'ArrowRight' });
  expect(separator).toHaveAttribute('aria-valuenow', '65');
  fireEvent.keyDown(separator, { key: 'ArrowLeft' });
  expect(separator).toHaveAttribute('aria-valuenow', '62');
});
