import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import type {
  AuthApi,
  FetchCaptchaResult,
  ForgotPasswordResult,
  ResetPasswordResult,
  VerifyPasswordOtpResult,
} from '../../types/auth';
import { ResetPasswordForm } from './ResetPasswordForm';

const mockAuthApi: AuthApi = {
  login: vi.fn(),
  fetchCaptcha: vi.fn(
    async (): Promise<FetchCaptchaResult> => ({
      ok: true,
      challenge: {
        captchaKey: 'test-key',
        captchaImageUrl:
          'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"></svg>',
      },
    }),
  ),
  sendOtp: vi.fn(),
  register: vi.fn(),
  forgotPassword: vi.fn(
    async (): Promise<ForgotPasswordResult> => ({ ok: true, phone: '09123334444' }),
  ),
  verifyPasswordOtp: vi.fn(
    async (): Promise<VerifyPasswordOtpResult> => ({
      ok: true,
      phone: '09123334444',
      otp: '123456',
    }),
  ),
  resetPassword: vi.fn(
    async (): Promise<ResetPasswordResult> => ({ ok: true, phone: '09123334444' }),
  ),
};

function renderResetForm() {
  return render(
    <ToastProvider>
      <ResetPasswordForm authApi={mockAuthApi} />
    </ToastProvider>,
  );
}

test('shows validation errors for empty reset fields', async () => {
  renderResetForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));
  expect(await screen.findByText('Enter your phone number.')).toBeVisible();
  expect(screen.getByText('Enter the captcha code.')).toBeVisible();
  expect(screen.getByText('Enter the 6-digit SMS code.')).toBeVisible();
  expect(screen.getByText('Enter your new password.')).toBeVisible();
  expect(screen.getByText('Confirm your new password.')).toBeVisible();
});

test('links back to the login page', async () => {
  renderResetForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  expect(screen.getByRole('link', { name: /Return to KarBoard Login/i })).toHaveAttribute(
    'href',
    '/login',
  );
});
