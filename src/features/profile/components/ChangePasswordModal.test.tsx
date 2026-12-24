import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { clearSession } from '../../../shared/api/session';
import { ChangePasswordModal } from './ChangePasswordModal';

afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
});

function captchaResponse() {
  return Response.json({
    provider: 'local',
    captcha_key: 'captcha-key',
    captcha_image: 'http://api.karboard.fpna.ir/captcha/image/captcha-key/',
  });
}

test('completes password reset through the Auth API flow', async () => {
  const requests: Array<{ path: string; method: string; body: BodyInit | null | undefined }> = [];
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init) => {
    const path = String(input);
    const method = init?.method ?? 'GET';
    requests.push({ path, method, body: init?.body });

    if (path === '/api/accounts/captcha/') return captchaResponse();
    if (path === '/api/accounts/password/forgot/') return Response.json({ phone: '09123456789' });
    if (path === '/api/accounts/password/verify-otp/')
      return Response.json({ phone: '09123456789', otp: '123456' });
    if (path === '/api/accounts/password/reset/') return Response.json({ phone: '09123456789' });

    return Response.json({ detail: 'Unexpected request.' }, { status: 404 });
  });
  vi.stubGlobal('fetch', fetch);

  render(<ChangePasswordModal onClose={vi.fn()} />);
  expect(await screen.findByRole('img', { name: 'Captcha challenge' })).toBeInTheDocument();

  fireEvent.change(screen.getByRole('textbox', { name: 'Phone number' }), {
    target: { value: '09123456789' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: 'Captcha code' }), {
    target: { value: 'ABCD' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Send SMS' }));

  await waitFor(() =>
    expect(requests.some(({ path }) => path === '/api/accounts/password/forgot/')).toBe(true),
  );
  for (const [index, digit] of [...'123456'].entries()) {
    fireEvent.change(screen.getByRole('textbox', { name: `Digit ${index + 1} of 6` }), {
      target: { value: digit },
    });
  }
  fireEvent.change(screen.getByLabelText('New password'), {
    target: { value: 'StrongPass9!' },
  });
  fireEvent.change(screen.getByLabelText('Confirm new password'), {
    target: { value: 'StrongPass9!' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(await screen.findByRole('status')).toHaveTextContent('Password updated successfully.');
  expect(requests.map(({ method, path }) => `${method} ${path}`)).toEqual([
    'GET /api/accounts/captcha/',
    'POST /api/accounts/password/forgot/',
    'GET /api/accounts/captcha/',
    'POST /api/accounts/password/verify-otp/',
    'POST /api/accounts/password/reset/',
  ]);
  expect(JSON.parse(String(requests[1]?.body))).toEqual({
    phone: '09123456789',
    captcha_key: 'captcha-key',
    captcha_value: 'ABCD',
  });
  expect(JSON.parse(String(requests[3]?.body))).toEqual({
    phone: '09123456789',
    otp: '123456',
  });
  expect(JSON.parse(String(requests[4]?.body))).toEqual({
    phone: '09123456789',
    password: 'StrongPass9!',
    password_confirm: 'StrongPass9!',
  });
});

test('shows the server error when the reset SMS request is rejected', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) =>
    String(input) === '/api/accounts/captcha/'
      ? captchaResponse()
      : Response.json({ detail: 'Phone is not registered.' }, { status: 400 }),
  );
  vi.stubGlobal('fetch', fetch);

  render(<ChangePasswordModal onClose={vi.fn()} />);
  await screen.findByRole('img', { name: 'Captcha challenge' });
  fireEvent.change(screen.getByRole('textbox', { name: 'Phone number' }), {
    target: { value: '09123456789' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: 'Captcha code' }), {
    target: { value: 'ABCD' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Send SMS' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Phone is not registered.');
  expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
    '/api/accounts/captcha/',
    '/api/accounts/password/forgot/',
    '/api/accounts/captcha/',
  ]);
});
