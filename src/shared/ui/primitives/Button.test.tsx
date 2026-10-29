import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import { Button } from './Button';

test('exposes an accessible name and busy state while loading', () => {
  render(
    <Button loading aria-label="Save task">
      Save
    </Button>,
  );

  const button = screen.getByRole('button', { name: 'Save task' });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
});

test('auth size uses full-width pill classes for Login CTAs', () => {
  render(
    <Button size="auth" type="submit">
      Log in
    </Button>,
  );

  const button = screen.getByRole('button', { name: 'Log in' });
  expect(button.className).toContain('h-field');
  expect(button.className).toContain('w-full');
  expect(button.className).toContain('max-w-field');
  expect(button.className).toContain('rounded-full');
});
