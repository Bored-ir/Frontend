import { expect, test, type Page } from '@playwright/test';

import { installCatalogMocks } from '../catalog-mocks';

async function register(page: Page, invitationPath?: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.route('**/api/accounts/captcha/', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        provider: 'local',
        captcha_key: 'e2e-captcha-key',
        captcha_image: 'https://api.karboard.fpna.ir/captcha/image/e2e-captcha-key/',
      }),
    });
  });

  await page.route('**/captcha/image/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64',
      ),
    });
  });

  await page.route('**/api/accounts/send-otp/', async (route) => {
    const payload = route.request().postDataJSON() as {
      phone?: string;
      captcha_key?: string;
      captcha_value?: string;
    };
    expect(payload.phone).toBeTruthy();
    expect(payload.captcha_key).toBe('e2e-captcha-key');
    expect(payload.captcha_value).toBeTruthy();
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ phone: payload.phone }),
    });
  });

  await page.route('**/api/accounts/register/', async (route) => {
    const payload = route.request().postDataJSON() as {
      phone?: string;
      otp?: string;
      password?: string;
      confirm_password?: string;
    };
    expect(payload.phone).toBeTruthy();
    expect(payload.otp).toHaveLength(6);
    expect(payload.password).toBeTruthy();
    expect(payload.confirm_password).toBe(payload.password);
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 42,
        phone_number: payload.phone,
        created_at: '2026-01-01T00:00:00Z',
      }),
    });
  });

  if (invitationPath) {
    await page.goto(invitationPath);
    await page.getByRole('button', { name: 'Create an account' }).click();
  } else await page.goto('/signup');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Get started with/i })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Captcha challenge' })).toBeVisible();

  await page.getByLabel('Phone number').fill('09123334444');
  await page.getByLabel('Password', { exact: true }).fill('Secret12!');
  await page.getByLabel('Confirm password').fill('Secret12!');
  await page.getByPlaceholder('Enter captcha code').fill('TEST');

  await page.getByRole('button', { name: 'Send SMS' }).click();
  await expect(page.getByText('SMS sent')).toBeVisible({ timeout: 5000 });

  const digits = page.getByLabel(/Digit \d+ of 6/);
  await expect(digits).toHaveCount(6);
  for (let i = 0; i < 6; i += 1) {
    await digits.nth(i).fill(String(i + 1));
  }

  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Account created')).toBeVisible({ timeout: 5000 });
  return errors;
}
test('signup page posts register after send-otp and links to login', async ({ page }) => {
  const errors = await register(page);
  await expect(page).toHaveURL(/\/login$/, { timeout: 5000 });

  await page.goto('/login');
  await expect(page.getByRole('link', { name: /Create an account/i })).toHaveAttribute(
    'href',
    '/signup',
  );
  expect(errors).toEqual([]);
});
test('signup and login preserve the invitation until confirmation', async ({ page }) => {
  const path = '/invite/' + 'a'.repeat(43);
  await installCatalogMocks(page);
  const errors = await register(page, path);
  await expect(page).toHaveURL('/login#returnTo=' + encodeURIComponent(path));
  await expect(page.getByRole('link', { name: /Create an account/i })).toHaveAttribute(
    'href',
    '/signup#returnTo=' + encodeURIComponent(path),
  );
  await page.getByLabel('PHONE NUMBER', { exact: true }).fill('09123334444');
  await page.getByLabel('PASSWORD', { exact: true }).fill('Secret12!');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(path);
  await expect(page.getByRole('button', { name: 'Join board' })).toBeVisible();
  expect(errors).toEqual([]);
});
