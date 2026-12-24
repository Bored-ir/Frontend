import { test, expect, type Page, type Route } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';

const path = '/invite/' + 'example_KarBoard-'.padEnd(43, 'A');
const accept = '**/api/boards/invite-links/' + path.slice(8) + '/accept/';

function checkPost(route: Route, access: string) {
  const request = route.request();
  expect(request.method()).toBe('POST');
  expect(request.postData()).toBeNull();
  expect(request.headers().authorization).toBe('Bearer ' + access);
  expect(request.headers().referer).toBeUndefined();
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  for (const button of await page.locator('dialog[open] button, main section button').all()) {
    const box = await button.boundingBox();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    }
  }
}

for (const language of ['en', 'fa']) {
  test('mocked create, copy and confirm a link in ' + language, async ({ page }, info) => {
    const fa = language === 'fa';
    const state = await installCatalogMocks(page);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const url = new URL(path, info.project.use.baseURL).href;
    let created = 0;
    let joined = 0;
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value: string) => {
            document.documentElement.dataset.copied = value;
          },
        },
      });
    });
    await page.route('**/api/boards/22/invite-link/', (route) => {
      checkPost(route, state.access);
      created++;
      return created === 1
        ? route.fulfill({ status: 503, json: {} })
        : route.fulfill({ status: 201, json: { url, expires_at: '2027-01-18T12:00:00Z' } });
    });
    const gate = Promise.withResolvers<void>();
    await page.route(accept, async (route) => {
      checkPost(route, state.access);
      joined++;
      await gate.promise;
      await route.fulfill({ json: { detail: 'Invitation accepted.', board_id: 21 } });
    });
    await loginToCatalog(page, '/boards/22?lang=' + language + '&theme=' + (fa ? 'dark' : 'light'));
    const open = button(fa ? 'دعوت' : 'Invite');
    await open.click();
    const link = button(fa ? 'لینک دعوت' : 'Invite link');
    await link.click();
    await button(fa ? 'با شماره تلفن' : 'By phone').click();
    await link.click();
    expect(created).toBe(0);
    const create = button(fa ? 'ساخت لینک دعوت' : 'Create invite link');
    await create.click();
    await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
    await create.click();
    const field = page.getByRole('dialog').getByRole('textbox');
    await expect(field).toHaveValue(url);
    const widths = info.project.name === 'chromium-mobile' ? [320, 375] : [768, 1440];
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 500 ? 720 : 900 });
      await expect(field).toBeVisible();
      await fits(page);
      await info.attach('modal-' + language + '-' + width, {
        body: await page.screenshot({
          path: info.outputPath('modal-' + language + '-' + width + '.png'),
          scale: 'css',
          animations: 'disabled',
        }),
        contentType: 'image/png',
      });
    }
    await button(fa ? 'کپی لینک' : 'Copy link').click();
    await expect(page.getByText(fa ? 'لینک کپی شد' : 'Link copied')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-copied', url);
    await page.keyboard.press('Escape');
    await open.click();
    await link.click();
    await expect(create).toBeVisible();
    expect(created).toBe(2);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await page.locator('main img.login-wave-image').evaluate(async (image) => {
      if (image instanceof HTMLImageElement) await image.decode();
    });
    if (fa) await button('Switch language to Persian').click();
    const join = button(fa ? 'پیوستن به برد' : 'Join board');
    await expect(join).toBeVisible();
    await expect(page.getByText('Test Member', { exact: true })).toBeVisible();
    await expect(page.locator('main')).toHaveAttribute('dir', fa ? 'rtl' : 'ltr');
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 500 ? 720 : 900 });
      await fits(page);
      await info.attach('confirm-' + language + '-' + width, {
        body: await page.screenshot({
          path: info.outputPath('confirm-' + language + '-' + width + '.png'),
          scale: 'css',
          animations: 'disabled',
        }),
        contentType: 'image/png',
      });
    }
    expect(joined).toBe(0);
    await join.evaluate((el) => {
      if (el instanceof HTMLButtonElement) {
        el.click();
        el.click();
      }
    });
    await expect(button(fa ? 'در حال پیوستن…' : 'Joining…')).toBeDisabled();
    await expect.poll(() => joined).toBe(1);
    gate.resolve();
    await expect(page.getByRole('status')).toContainText(
      fa ? 'به برد پیوستید' : 'You joined the board',
    );
    await expect(page).toHaveURL(/\/boards\/21(\?|$)/);
    await expect(page.getByText('Software Engineering', { exact: true }).first()).toBeVisible();
    expect(joined).toBe(1);
  });
}

test('logged-out visitor confirms after login, retries failure and can cancel', async ({
  page,
}) => {
  await installCatalogMocks(page);
  let calls = 0;
  await page.route(accept, (route) =>
    route.fulfill({ status: ++calls === 1 ? 503 : 410, json: {} }),
  );
  await page.goto(path);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByLabel('PHONE NUMBER', { exact: true }).fill('09120000000');
  await page.getByLabel('PASSWORD', { exact: true }).fill('synthetic-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(path);
  const join = page.getByRole('button', { name: 'Join board' });
  await expect(join).toBeVisible();
  expect(calls).toBe(0);
  await join.click();
  await expect(page.getByRole('alert')).toContainText('try again');
  await join.click();
  await expect(page.getByRole('alert')).toContainText('expired');
  await expect(join).toHaveCount(0);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL('/home');
});

for (const [status, message] of [
  [404, 'invalid or has already been used'],
  [403, 'permission'],
  [401, 'session expired'],
] as const) {
  test('handles invitation response ' + status, async ({ page }) => {
    await installCatalogMocks(page);
    await page.route(accept, (route) => route.fulfill({ status, json: { detail: path } }));
    await loginToCatalog(page, path);
    await page.getByRole('button', { name: 'Join board' }).click();
    await expect(page.getByText(message, { exact: false })).toBeVisible();
    await expect(page.getByText(path)).toHaveCount(0);
    if (status === 401) await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
  });
}

test('malformed tokens never reach the API', async ({ page }) => {
  const state = await installCatalogMocks(page);
  await page.goto('/invite/bad%2Ftoken');
  await expect(page.getByRole('alert')).toContainText('invalid');
  await expect(page.getByRole('button', { name: 'Join board' })).toHaveCount(0);
  expect(state.requests.every((request) => !request.includes('invite-links'))).toBe(true);
});
