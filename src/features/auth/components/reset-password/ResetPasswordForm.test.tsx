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
  fetchCaptcha: vi.fn(async (): Promise<FetchCaptchaResult> => ({
    ok: true,
    challenge: {
      provider: 'local',
      captchaKey: 'test-key',
      captchaImageUrl:
        'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"></svg>',
    },
  })),
  sendOtp: vi.fn(),
  register: vi.fn(),
  forgotPassword: vi.fn(async (): Promise<ForgotPasswordResult> => ({
    ok: true,
    phone: '09123334444',
  })),
  verifyPasswordOtp: vi.fn(async (): Promise<VerifyPasswordOtpResult> => ({
    ok: true,
    phone: '09123334444',
    otp: '123456',
  })),
  resetPassword: vi.fn(async (): Promise<ResetPasswordResult> => ({
    ok: true,
    phone: '09123334444',
  })),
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
  expect(await screen.findByRole('img', { name: 'Captcha challenge' })).toBeVisible();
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

test('shows password rule errors on the new-password field while typing', async () => {
  renderResetForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'Password1' } });
  expect(
    await screen.findByText(
      'Password must contain at least 8 characters including uppercase, lowercase, number, and special character.',
    ),
  ).toBeVisible();
});

test('renders Persian copy and Persian phone digits when language is fa', async () => {
  render(
    <ToastProvider>
      <ResetPasswordForm authApi={mockAuthApi} language="fa" />
    </ToastProvider>,
  );
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  expect(screen.getByRole('heading', { name: 'بازیابی رمز عبور' })).toBeVisible();
  expect(screen.getByText('کاربورد')).toBeVisible();
  const phone = screen.getByLabelText('شماره موبایل');
  const captcha = await screen.findByLabelText('کد امنیتی');
  // Persian placeholders read right to left, but typed digits and codes run left to right.
  expect(phone).toHaveAttribute('dir', 'rtl');
  expect(captcha).toHaveAttribute('dir', 'rtl');
  fireEvent.change(phone, { target: { value: '09123456789' } });
  fireEvent.change(captcha, { target: { value: 'AB12' } });
  expect(phone).toHaveValue('۰۹۱۲۳۴۵۶۷۸۹');
  expect(phone).toHaveAttribute('dir', 'ltr');
  expect(captcha).toHaveAttribute('dir', 'ltr');
  expect(screen.getByLabelText('رمز عبور جدید')).toHaveAttribute('dir', 'rtl');
  expect(screen.getByRole('button', { name: 'بازیابی رمز عبور' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'بازگشت به ورود کاربورد' })).toHaveAttribute(
    'href',
    '/login',
  );
});
