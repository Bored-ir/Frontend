import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import type { AuthApi, FetchCaptchaResult, RegisterResult, SendOtpResult } from '../../types/auth';
import { SignupForm } from './SignupForm';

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
  sendOtp: vi.fn(async (): Promise<SendOtpResult> => ({ ok: true, phone: '09123334444' })),
  register: vi.fn(
    async ({ phone }): Promise<RegisterResult> => ({
      ok: true,
      user: { id: '1', displayName: phone, phone },
    }),
  ),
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
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText('Enter your phone number.')).toBeVisible();
  expect(screen.getByText('Enter your password.')).toBeVisible();
  expect(screen.getByText('Confirm your password.')).toBeVisible();
  expect(screen.getByText('Enter the captcha code.')).toBeVisible();
  expect(screen.getByText('Enter the 6-digit SMS code.')).toBeVisible();
});

test('links to the login page', async () => {
  renderSignupForm();
  await waitFor(() => expect(mockAuthApi.fetchCaptcha).toHaveBeenCalled());
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
});
