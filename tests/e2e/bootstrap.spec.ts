import { expect, test } from '@playwright/test';

for (const demo of [
  { path: '/ui-kit', heading: 'UI kit showcase' },
  { path: '/ui-kit-glass', heading: 'Glass UI showcase' },
]) {
  test(`${demo.path} renders and supports themes and keyboard modal dismissal`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    const response = await page.goto(demo.path);
    expect(response?.ok()).toBe(true);
    await expect(page).toHaveTitle('KarBoard — UI Kit');
    await expect(page.getByRole('heading', { level: 1, name: demo.heading })).toBeVisible();
    await expect(page.getByRole('heading', { name: '3. Form components' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Light mode', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    const status = page.getByRole('button', { name: 'Status', exact: true });
    await status.click();
    const options = page.getByRole('listbox');
    await expect(options).toBeVisible();
    const triggerBounds = await status.boundingBox();
    const panelBounds = await options.boundingBox();
    expect(triggerBounds).not.toBeNull();
    expect(panelBounds).not.toBeNull();
    expect(panelBounds?.width).toBeGreaterThanOrEqual(triggerBounds?.width ?? Infinity);
    await page.getByRole('option', { name: 'Completed', exact: true }).click();
    await expect(status).toHaveText('Completed');
    await expect(options).toBeHidden();

    const trigger = page.getByRole('button', { name: 'Create project', exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Create Project', exact: true });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}

test('root opens the original solid kit and unknown routes remain explicit', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/ui-kit$/);
  await expect(page.getByRole('heading', { level: 1, name: 'UI kit showcase' })).toBeVisible();
  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: '/ui-kit', exact: true })).toHaveAttribute(
    'href',
    '/ui-kit',
  );
});

test('render failures show safe focused recovery and can be retried', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(() => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Synthetic sensitive storage failure');
      },
    });
    window.addEventListener(
      'restore-demo-storage',
      () => {
        if (original) Object.defineProperty(window, 'localStorage', original);
      },
      { once: true },
    );
  });
  await page.goto('/ui-kit');
  await expect(
    page.getByRole('heading', { name: 'This page could not be displayed' }),
  ).toBeFocused();
  await expect(page.getByRole('main')).not.toContainText('Synthetic sensitive storage failure');
  await page.evaluate(() => window.dispatchEvent(new Event('restore-demo-storage')));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'UI kit showcase' })).toBeVisible();
  expect(errors).toEqual([]);
});
