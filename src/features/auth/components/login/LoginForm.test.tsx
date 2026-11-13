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
