import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import type { AuthApi, FetchCaptchaResult, SendOtpResult } from '../../types/auth';
import { SignupForm } from './SignupForm';

afterEach(() => {
  delete window.turnstile;
});

function stubTurnstile(token = 'widget-token') {
  const renderWidget = vi.fn(
    (_container: HTMLElement, options: { callback: (value: string) => void }) => {
      options.callback(token);
      return 'widget-1';
    },
  );
  window.turnstile = {
    render: renderWidget,
    reset: vi.fn(),
    remove: vi.fn(),
  };
  return renderWidget;
}

function createAuthApi(overrides: Partial<AuthApi> = {}): AuthApi {
  return {
    login: vi.fn(),
    fetchCaptcha: vi.fn(async (): Promise<FetchCaptchaResult> => ({
      ok: true,
      challenge: { provider: 'turnstile', siteKey: 'site-key' },
    })),
    sendOtp: vi.fn(async (): Promise<SendOtpResult> => ({ ok: true, phone: '09123334444' })),
    register: vi.fn(),
    forgotPassword: vi.fn(),
    verifyPasswordOtp: vi.fn(),
    resetPassword: vi.fn(),
    ...overrides,
  };
}

test('signup keeps the old image captcha hidden until the provider is known', async () => {
  const renderWidget = stubTurnstile();
  let resolveCaptcha: ((result: FetchCaptchaResult) => void) | undefined;
  const authApi = createAuthApi({
    fetchCaptcha: vi.fn(
      () =>
        new Promise<FetchCaptchaResult>((resolve) => {
          resolveCaptcha = resolve;
        }),
    ),
  });
  render(
    <ToastProvider>
      <SignupForm authApi={authApi} />
    </ToastProvider>,
  );

  expect(await screen.findByText('Loading captcha…')).toBeVisible();
  expect(screen.queryByPlaceholderText('Enter captcha code')).not.toBeInTheDocument();
  expect(screen.queryByRole('img', { name: 'Captcha challenge' })).not.toBeInTheDocument();

  resolveCaptcha?.({ ok: true, challenge: { provider: 'turnstile', siteKey: 'site-key' } });
  await waitFor(() => expect(renderWidget).toHaveBeenCalled());
  expect(screen.queryByPlaceholderText('Enter captcha code')).not.toBeInTheDocument();
  expect(screen.queryByRole('img', { name: 'Captcha challenge' })).not.toBeInTheDocument();
});

test('signup renders Turnstile and sends the widget token', async () => {
  const renderWidget = stubTurnstile();
  const authApi = createAuthApi();
  render(
    <ToastProvider>
      <SignupForm authApi={authApi} />
    </ToastProvider>,
  );

  await waitFor(() => expect(authApi.fetchCaptcha).toHaveBeenCalled());
  await waitFor(() => expect(renderWidget).toHaveBeenCalled());
  expect(screen.queryByRole('img', { name: 'Captcha challenge' })).not.toBeInTheDocument();
  expect(screen.queryByPlaceholderText('Enter captcha code')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Refresh captcha' })).toBeVisible();
  expect(screen.queryByText('Refresh captcha')).not.toBeInTheDocument();

  fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '09123334444' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Secret12!' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Secret12!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send SMS' }));

  await waitFor(() =>
    expect(authApi.sendOtp).toHaveBeenCalledWith({
      phone: '09123334444',
      provider: 'turnstile',
      captchaToken: 'widget-token',
    }),
  );
});

test('a Turnstile 503 fallback switches the form to the local image captcha', async () => {
  const renderWidget = stubTurnstile();
  const fetchCaptcha = vi
    .fn<AuthApi['fetchCaptcha']>()
    .mockResolvedValueOnce({
      ok: true,
      challenge: { provider: 'turnstile', siteKey: 'site-key' },
    })
    .mockResolvedValueOnce({
      ok: true,
      challenge: {
        provider: 'local',
        captchaKey: 'fallback-key',
        captchaImageUrl:
          'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"></svg>',
      },
    });
  const sendOtp = vi.fn(async (): Promise<SendOtpResult> => ({
    ok: false,
    code: 'captcha_fallback',
    message: 'The CAPTCHA service is temporarily unavailable. Please try again.',
  }));
  const authApi = createAuthApi({ fetchCaptcha, sendOtp });

  render(
    <ToastProvider>
      <SignupForm authApi={authApi} />
    </ToastProvider>,
  );

  await waitFor(() => expect(fetchCaptcha).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(renderWidget).toHaveBeenCalled());
  fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '09123334444' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send SMS' }));

  expect(await screen.findByRole('img', { name: 'Captcha challenge' })).toBeVisible();
  expect(screen.getByPlaceholderText('Enter captcha code')).toBeVisible();
  expect(sendOtp).toHaveBeenCalledTimes(1);
});

test('the Turnstile refresh icon fetches a new challenge', async () => {
  stubTurnstile();
  const authApi = createAuthApi();
  render(
    <ToastProvider>
      <SignupForm authApi={authApi} />
    </ToastProvider>,
  );

  await waitFor(() => expect(authApi.fetchCaptcha).toHaveBeenCalledTimes(1));
  fireEvent.click(await screen.findByRole('button', { name: 'Refresh captcha' }));
  await waitFor(() => expect(authApi.fetchCaptcha).toHaveBeenCalledTimes(2));
});
