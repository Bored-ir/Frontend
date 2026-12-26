import { expect, test } from '@playwright/test';

test('reset password page posts forgot, verify-otp, and reset', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.route('**/api/accounts/captcha/', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        provider: 'local',
        captcha_key: 'e2e-reset-captcha',
        captcha_image: 'https://api.karboard.fpna.ir/captcha/image/e2e-reset-captcha/',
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

  await page.route('**/api/accounts/password/forgot/', async (route) => {
    const payload = route.request().postDataJSON() as {
      phone?: string;
      captcha_key?: string;
      captcha_value?: string;
    };
    expect(payload.phone).toBeTruthy();
    expect(payload.captcha_key).toBe('e2e-reset-captcha');
    expect(payload.captcha_value).toBeTruthy();
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ phone: payload.phone }),
    });
  });

  await page.route('**/api/accounts/password/verify-otp/', async (route) => {
    const payload = route.request().postDataJSON() as { phone?: string; otp?: string };
    expect(payload.otp).toBe('123456');
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ phone: payload.phone, otp: payload.otp }),
    });
  });

  await page.route('**/api/accounts/password/reset/', async (route) => {
    const payload = route.request().postDataJSON() as {
      phone?: string;
      password?: string;
      password_confirm?: string;
    };
    expect(payload.password).toBe('Secret123!');
    expect(payload.password_confirm).toBe('Secret123!');
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ phone: payload.phone }),
    });
  });

  await page.goto('/reset-password');
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Recover access/i })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Captcha challenge' })).toBeVisible();

  await page.getByLabel('Phone number').fill('09123334444');
  await page.getByPlaceholder('ENTER CODE ABOVE').fill('TEST');
  await page.getByRole('button', { name: 'Send SMS' }).click();
  await expect(page.getByText('SMS sent')).toBeVisible({ timeout: 5000 });

  const digits = page.getByLabel(/Digit \d+ of 6/);
  await expect(digits).toHaveCount(6);
  const code = '123456';
  for (let i = 0; i < 6; i += 1) {
    await digits.nth(i).fill(code[i]!);
  }

  await page.getByPlaceholder('Enter your new password').fill('Secret123!');
  await page.getByPlaceholder('Confirm your new password').fill('Secret123!');
  await page.getByRole('button', { name: 'Reset password' }).click();

  await expect(page.getByText('Password reset')).toBeVisible({ timeout: 5000 });
  await expect(page).toHaveURL(/\/login$/, { timeout: 5000 });

  await page.goto('/login');
  await expect(page.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
    'href',
    '/reset-password',
  );
  expect(errors).toEqual([]);
});
