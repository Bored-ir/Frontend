import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';

import { App } from './App';

test('announces readiness in a semantic main landmark', () => {
  render(<App />);

  const main = screen.getByRole('main');
  expect(
    within(main).getByRole('heading', { level: 1, name: 'زیرساخت تک‌رای آماده است' }),
  ).toBeVisible();
  expect(within(main).getByText(/طراحی صفحه‌ها و اتصال به سرور/)).toBeVisible();
});
