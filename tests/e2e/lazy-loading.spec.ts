import { expect, test } from '@playwright/test';
import { openBoardTask, closeCardDetails, cardDetails } from './card-details';

test('demo board loads editor assets on first use and reuses them on reopen', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  });
  await page.goto('/sprint-board?mode=demo');
  await expect(page.locator('.sprint-columns')).toBeVisible();
  await expect(
    page.locator('link[rel="modulepreload"][href*="/DemoSprintBoardPage-"]'),
  ).toHaveCount(1);
  expect(scripts.filter((name) => name.includes('/DemoSprintBoardPage-'))).toHaveLength(1);
  expect(
    scripts.some((name) =>
      /\/(ApiSprintBoardPage|DemoActivityLogs|TaskDetailsPanel|CreateTaskModal|CsvCardImportModal|BoardAppearanceModal|AnimatedSprintBoard)-/.test(
        name,
      ),
    ),
  ).toBe(false);
  await openBoardTask(page, 'Implement real-time updates');
  await closeCardDetails(cardDetails(page));
  await openBoardTask(page, 'Implement real-time updates');
  expect(scripts.filter((name) => name.includes('/TaskDetailsPanel-'))).toHaveLength(1);
});

test('login illustration animates on screen and stops for reduced motion', async ({ page }) => {
  const backgrounds: string[] = [];
  page.on('request', (request) => {
    if (/\/(login-marble-waves|auth-dark-waves)-/.test(request.url())) {
      backgrounds.push(request.url());
    }
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.locator('link[rel="modulepreload"][href*="SprintBoardPage-"]')).toHaveCount(0);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const board = page.locator('.login-sprint-board');
  await expect(board).toBeVisible();
  // Measure layout independently of the floating illustration's animated transform.
  const initialHeight = await board.evaluate((element) => getComputedStyle(element).height);
  await expect(board.locator('.login-card-enter').first()).toHaveCSS(
    'animation-name',
    'login-card-enter',
    { timeout: 8500 },
  );
  await expect(board.locator('.login-card-leave').first()).toHaveCSS('visibility', 'hidden');
  expect(await board.evaluate((element) => getComputedStyle(element).height)).toBe(initialHeight);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(
    board.locator('.login-card-enter, .login-card-leave, .login-sprint-card-active'),
  ).toHaveCount(0);
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(backgrounds).toHaveLength(1);
});

test('direct board preload keeps the API and demo code separate', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  });
  await page.route('**/api/accounts/refresh/', (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto('/boards/21?mode=demo');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.locator('link[rel="modulepreload"][href*="/ApiSprintBoardPage-"]')).toHaveCount(
    1,
  );
  expect(scripts.some((name) => name.includes('/DemoSprintBoardPage-'))).toBe(false);
});

test('login keeps a static wallpaper if canvas transfer and WebGL are unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
      value: undefined,
    });
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
  });
  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeEnabled();
  const wallpaper = page.locator('img.login-wave-image');
  await expect
    .poll(() =>
      wallpaper.evaluate((image) => image instanceof HTMLImageElement && image.naturalWidth > 0),
    )
    .toBe(true);
  await expect(wallpaper).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
});
