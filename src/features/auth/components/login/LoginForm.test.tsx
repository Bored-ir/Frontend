import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import type { AuthApi, LoginResult } from '../../types/auth';
import { LoginForm } from './LoginForm';

const mockAuthApi: AuthApi = {
  login: vi.fn(async ({ phone }): Promise<LoginResult> => ({
    ok: true,
    user: { id: phone, displayName: 'KarBoard Member', phone },
  })),
  fetchCaptcha: vi.fn(),
  sendOtp: vi.fn(),
  register: vi.fn(),
  forgotPassword: vi.fn(),
  verifyPasswordOtp: vi.fn(),
  resetPassword: vi.fn(),
};

function renderLoginForm() {
  return render(
    <ToastProvider>
      <LoginForm authApi={mockAuthApi} />
    </ToastProvider>,
  );
}

test('shows validation errors for empty credentials', async () => {
  renderLoginForm();
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByText('Enter your phone number.')).toBeVisible();
  expect(screen.getByText('Enter your password.')).toBeVisible();
});

test('clamps phone input to 11 digits', () => {
  renderLoginForm();
  const phone = screen.getByLabelText('PHONE NUMBER');
  fireEvent.change(phone, { target: { value: '091234567890123' } });
  expect(phone).toHaveValue('09123456789');
});

test('renders Persian copy and Persian phone digits when language is fa', () => {
  render(
    <ToastProvider>
      <LoginForm authApi={mockAuthApi} language="fa" />
    </ToastProvider>,
  );
  expect(screen.getByRole('heading', { name: 'خوش آمدید' })).toBeVisible();
  expect(screen.getByText('کاربورد')).toBeVisible();
  const phone = screen.getByLabelText('شماره موبایل');
  // The Persian placeholder reads right to left, but typed digits run left to right.
  expect(phone).toHaveAttribute('dir', 'rtl');
  fireEvent.change(phone, { target: { value: '09123456789' } });
  expect(phone).toHaveValue('۰۹۱۲۳۴۵۶۷۸۹');
  expect(phone).toHaveAttribute('dir', 'ltr');
  expect(screen.getByLabelText('رمز عبور')).toHaveAttribute('dir', 'rtl');
  expect(screen.getByRole('button', { name: 'ورود' })).toBeVisible();
});

test('shows Persian error toast when login fails in fa mode', async () => {
  const failingApi: AuthApi = {
    ...mockAuthApi,
    login: vi.fn(async (): Promise<LoginResult> => ({
      ok: false,
      code: 'invalid_credentials',
      message: 'Invalid phone number or password.',
    })),
  };
  render(
    <ToastProvider language="fa">
      <LoginForm authApi={failingApi} language="fa" />
    </ToastProvider>,
  );
  fireEvent.change(screen.getByLabelText('شماره موبایل'), {
    target: { value: '09120000000' },
  });
  fireEvent.change(screen.getByLabelText('رمز عبور'), {
    target: { value: 'karboard' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'ورود' }));

  await waitFor(() => {
    expect(screen.getByText('ورود ناموفق بود')).toBeVisible();
    expect(screen.getByText('شماره موبایل یا رمز عبور نادرست است.')).toBeVisible();
  });
  expect(screen.getByRole('button', { name: 'بستن اعلان' })).toBeVisible();
});

test('shows success toast after login adapter resolves', async () => {
  renderLoginForm();
  fireEvent.change(screen.getByLabelText('PHONE NUMBER'), {
    target: { value: '09120000000' },
  });
  fireEvent.change(screen.getByLabelText('PASSWORD'), {
    target: { value: 'karboard' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

  expect(screen.getByRole('button', { name: 'Log in' })).toHaveAttribute('aria-busy', 'true');
  await waitFor(() => {
    expect(screen.getByText('Logged in successfully')).toBeVisible();
    expect(screen.getByText('Welcome back to KarBoard.')).toBeVisible();
  });
  expect(mockAuthApi.login).toHaveBeenCalled();
});
