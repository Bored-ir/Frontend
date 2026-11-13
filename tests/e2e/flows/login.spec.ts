import { expect, test } from '@playwright/test';

test('login page posts to accounts login and shows success', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.route('**/api/accounts/login/', async (route) => {
    const payload = route.request().postDataJSON() as { phone?: string; password?: string };
    expect(payload.phone).toBeTruthy();
    expect(payload.password).toBeTruthy();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ phone: payload.phone }),
    });
  });

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

  await page.getByLabel('PHONE NUMBER').fill('09123334444');
  await page.getByLabel('PASSWORD', { exact: true }).fill('secret12');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Logged in successfully')).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Welcome back to KarBoard.')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBe(true);
  expect(errors).toEqual([]);
});
