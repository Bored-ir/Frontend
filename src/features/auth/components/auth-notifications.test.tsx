import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { ToastContext } from '../../../shared/ui/feedback/toast-context';
import type { AuthApi, SendOtpResult } from '../types/auth';
import { ResetPasswordForm } from './reset-password/ResetPasswordForm';
import { SignupForm } from './signup/SignupForm';

function createApi(): AuthApi {
  return {
    login: vi.fn(),
    fetchCaptcha: vi.fn().mockResolvedValue({
      ok: true,
      challenge: { captchaKey: 'test', captchaImageUrl: '/captcha/test' },
    }),
    sendOtp: vi.fn().mockResolvedValue({ ok: true, phone: '09123334444' }),
    register: vi.fn().mockResolvedValue({
      ok: true,
      user: { id: '1', displayName: 'Member', phone: '09123334444' },
    }),
    forgotPassword: vi.fn().mockResolvedValue({ ok: true, phone: '09123334444' }),
    verifyPasswordOtp: vi.fn().mockResolvedValue({ ok: true, phone: '09123334444', otp: '123456' }),
    resetPassword: vi.fn().mockResolvedValue({ ok: true, phone: '09123334444' }),
  };
}

afterEach(() => vi.useRealTimers());

for (const { name, Form, submit, success, password, confirm, failure } of [
  {
    name: 'signup',
    Form: SignupForm,
    submit: 'Create account',
    success: 'Account created',
    password: 'Password',
    confirm: 'Confirm password',
    failure: 'Sign-up failed',
  },
  {
    name: 'reset',
    Form: ResetPasswordForm,
    submit: 'Reset password',
    success: 'Password reset',
    password: 'New password',
    confirm: 'Confirm new password',
    failure: 'Password reset failed',
  },
]) {
  describe(`${name} notifications`, () => {
    function fill() {
      fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '09123334444' } });
      fireEvent.change(screen.getByLabelText('Captcha code'), { target: { value: 'ABCD' } });
      fireEvent.change(screen.getByLabelText(password, { exact: true }), {
        target: { value: 'secret123' },
      });
      fireEvent.change(screen.getByLabelText(confirm), { target: { value: 'secret123' } });
      fireEvent.change(screen.getByLabelText('Digit 1 of 6'), { target: { value: '123456' } });
    }

    test('delivers one SMS notification to the current toast context without reloading CAPTCHA', async () => {
      const api = createApi();
      let finish: (value: SendOtpResult) => void = () => {
        throw new Error('Request not started');
      };
      const send = vi.fn(
        () =>
          new Promise<SendOtpResult>((resolve) => {
            finish = resolve;
          }),
      );
      api.sendOtp = send;
      api.forgotPassword = send;
      const previous = { push: vi.fn() };
      const current = { push: vi.fn() };
      const { rerender } = render(
        <ToastContext.Provider value={previous}>
          <Form authApi={api} />
        </ToastContext.Provider>,
      );
      await act(async () => {});
      fill();
      fireEvent.click(screen.getByRole('button', { name: 'Send SMS' }));
      expect(screen.getByLabelText('Phone number')).toBeDisabled();
      const captchaCalls = vi.mocked(api.fetchCaptcha).mock.calls.length;
      rerender(
        <ToastContext.Provider value={current}>
          <Form authApi={api} />
        </ToastContext.Provider>,
      );
      await act(async () => finish({ ok: true, phone: '09123334444' }));
      expect(previous.push).not.toHaveBeenCalled();
      expect(current.push).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ title: 'SMS sent' }),
      );
      expect(api.fetchCaptcha).toHaveBeenCalledTimes(captchaCalls);
      expect(screen.getByText('Expires in 05:00')).toBeVisible();
    });

    test('reports each failed SMS attempt once, retaining errors through quiet CAPTCHA refresh', async () => {
      const api = createApi();
      const failureResult: SendOtpResult = {
        ok: false,
        code: 'network',
        message: 'SMS unavailable',
      };
      api.sendOtp = vi.fn().mockResolvedValue(failureResult);
      api.forgotPassword = vi.fn().mockResolvedValue(failureResult);
      const toast = { push: vi.fn() };
      render(
        <StrictMode>
          <ToastContext.Provider value={toast}>
            <Form authApi={api} />
          </ToastContext.Provider>
        </StrictMode>,
      );
      await act(async () => {});
      for (let attempt = 1; attempt <= 2; attempt++) {
        fill();
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send SMS' })));
        expect(toast.push).toHaveBeenCalledTimes(attempt);
        expect(toast.push).toHaveBeenLastCalledWith(
          expect.objectContaining({ title: 'Could not send SMS', description: 'SMS unavailable' }),
        );
        expect(screen.getByLabelText('Captcha code')).toHaveValue('');
        expect(screen.getByRole('button', { name: 'Send SMS' })).toBeEnabled();
      }
    });

    test('reports the same submit error again after retry without duplicate toasts on rerender', async () => {
      const api = createApi();
      const failureResult = { ok: false, code: 'network', message: 'Please retry' };
      api.register = vi.fn().mockResolvedValue(failureResult);
      api.verifyPasswordOtp = vi.fn().mockResolvedValue(failureResult);
      const toast = { push: vi.fn() };
      render(
        <ToastContext.Provider value={toast}>
          <Form authApi={api} />
        </ToastContext.Provider>,
      );
      await act(async () => {});
      for (let attempt = 1; attempt <= 2; attempt++) {
        fill();
        await act(async () => fireEvent.click(screen.getByRole('button', { name: submit })));
        expect(toast.push).toHaveBeenCalledTimes(attempt);
        expect(toast.push).toHaveBeenLastCalledWith(
          expect.objectContaining({ title: failure, description: 'Please retry' }),
        );
      }
    });

    test('notifies success and returns to login after the existing delay', async () => {
      vi.useFakeTimers();
      const toast = { push: vi.fn() };
      const navigate = vi.fn();
      render(
        <StrictMode>
          <ToastContext.Provider value={toast}>
            <Form authApi={createApi()} onSuccessNavigate={navigate} />
          </ToastContext.Provider>
        </StrictMode>,
      );
      await act(async () => {});
      fill();
      await act(async () => fireEvent.click(screen.getByRole('button', { name: submit })));
      expect(toast.push).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ title: success }),
      );
      expect(navigate).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(900));
      expect(navigate).toHaveBeenCalledTimes(1);
    });

    test('cancels pending success navigation when leaving the form', async () => {
      vi.useFakeTimers();
      const navigate = vi.fn();
      const { unmount } = render(
        <ToastContext.Provider value={{ push: vi.fn() }}>
          <Form authApi={createApi()} onSuccessNavigate={navigate} />
        </ToastContext.Provider>,
      );
      await act(async () => {});
      fill();
      await act(async () => fireEvent.click(screen.getByRole('button', { name: submit })));
      unmount();
      act(() => vi.advanceTimersByTime(900));
      expect(navigate).not.toHaveBeenCalled();
    });
  });
}
