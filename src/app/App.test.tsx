import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';

import { App } from './App';

test('renders the UI kit showcase for peer review', () => {
  window.history.pushState({}, '', '/ui-kit');
  render(<App />);

  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { level: 1, name: 'UI kit showcase' })).toBeVisible();
  expect(within(main).getByRole('heading', { name: '2. Buttons and variants' })).toBeVisible();
  expect(within(main).getByRole('heading', { name: '3. Form components' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Dark mode' })).toBeVisible();
});
