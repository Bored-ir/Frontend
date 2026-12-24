import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import type { AuthApi, FetchCaptchaResult, RegisterResult, SendOtpResult } from '../../types/auth';
import { SignupForm } from './SignupForm';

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
  sendOtp: vi.fn(async (): Promise<SendOtpResult> => ({ ok: true, phone: '09123334444' })),
  register: vi.fn(async ({ phone }): Promise<RegisterResult> => ({
    ok: true,
    user: { id: '1', displayName: phone, phone },
  })),
  forgotPassword: vi.fn(),
  verifyPasswordOtp: vi.fn(),
  resetPassword: vi.fn(),
};

function renderSignupForm() {
  return render(
    <ToastProvider>
      <SignupForm authApi={mockAuthApi} />
    </ToastProvider>,
  );
}

test('shows validation errors for empty signup fields', async () => {
  renderSignupForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  expect(await screen.findByRole('img', { name: 'Captcha challenge' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText('Enter your phone number.')).toBeVisible();
  expect(screen.getByText('Enter your password.')).toBeVisible();
  expect(screen.getByText('Confirm your password.')).toBeVisible();
  expect(screen.getByText('Enter the captcha code.')).toBeVisible();
  expect(screen.getByText('Enter the 6-digit SMS code.')).toBeVisible();
});

test('shows password rule errors on the password field while typing', async () => {
  renderSignupForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password1' } });
  expect(
    await screen.findByText(
      'Password must contain at least 8 characters including uppercase, lowercase, number, and special character.',
    ),
  ).toBeVisible();
});

test('clamps phone input to 11 digits', async () => {
  renderSignupForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  const phone = screen.getByLabelText('Phone number');
  fireEvent.change(phone, { target: { value: '091234567890123' } });
  expect(phone).toHaveValue('09123456789');
});

test('links to the login page', async () => {
  renderSignupForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
});

test('renders Persian copy and Persian phone digits when language is fa', async () => {
  render(
    <ToastProvider>
      <SignupForm authApi={mockAuthApi} language="fa" />
    </ToastProvider>,
  );
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  expect(screen.getByRole('heading', { name: 'ساخت حساب کاربری' })).toBeVisible();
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
  expect(screen.getByLabelText('رمز عبور')).toHaveAttribute('dir', 'rtl');
  expect(screen.getByRole('button', { name: 'ساخت حساب' })).toBeVisible();
});
