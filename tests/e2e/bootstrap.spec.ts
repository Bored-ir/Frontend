import { expect, test } from '@playwright/test';

test('production shell is Persian, RTL, styled and free of application errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/');
  expect(response?.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page).toHaveTitle('تک‌رای — آماده‌سازی');
  const main = page.getByRole('main');
  const heading = main.getByRole('heading', { level: 1, name: 'زیرساخت تک‌رای آماده است' });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS('font-weight', '600');
  await expect(main).toHaveCSS('direction', 'rtl');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});
