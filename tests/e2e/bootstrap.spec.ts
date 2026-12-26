import { expect, test, type ConsoleMessage } from '@playwright/test';
import { uiKitPreviewOrigin } from './ui-kit-preview';

const refreshPath = '/api/accounts/refresh/';
test.beforeEach(({ page }) =>
  page.route(`**${refreshPath}`, (route) =>
    route.fulfill({ json: { detail: 'Refresh cookie is missing.' }, status: 401 }),
  ),
);

function isUnexpectedConsoleError(message: ConsoleMessage) {
  const expectedMissingCookie =
    message.location().url.endsWith(refreshPath) && message.text().includes('status of 401');
  return message.type() === 'error' && !expectedMissingCookie;
}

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
      if (isUnexpectedConsoleError(message)) errors.push(message.text());
    });

    const response = await page.goto(new URL(demo.path, uiKitPreviewOrigin).href);
    expect(response?.ok()).toBe(true);
    await expect(page).toHaveTitle('KarBoard — Work together. Move forward.');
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

test('root opens the landing page and unknown routes remain explicit', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /Move forward\./ })).toBeVisible();
  const banner = page.getByRole('banner');
  const loginLink = banner.getByRole('link', { name: 'Log in', exact: true });
  if (!(await loginLink.isVisible())) {
    await banner.getByRole('button', { name: 'Open menu' }).click();
  }
  await loginLink.click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: '/login', exact: true })).toHaveAttribute(
    'href',
    '/login',
  );
});

test('render failures show safe focused recovery and can be retried', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (isUnexpectedConsoleError(message)) errors.push(message.text());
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
  await page.goto('/login');
  await expect(
    page.getByRole('heading', { name: 'This page could not be displayed' }),
  ).toBeFocused();
  await expect(page.getByRole('main')).not.toContainText('Synthetic sensitive storage failure');
  await expect(page.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/login');
  await page.evaluate(() => window.dispatchEvent(new Event('restore-demo-storage')));
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
  expect(errors).toEqual([]);
});
