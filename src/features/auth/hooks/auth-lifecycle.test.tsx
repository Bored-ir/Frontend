import { act, renderHook } from '@testing-library/react';
import { StrictMode, type FormEvent } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { AuthApi, FetchCaptchaResult, SendOtpResult } from '../types/auth';
import { useResetPasswordForm } from './useResetPasswordForm';
import { useSignupForm } from './useSignupForm';

function deferred<T>() {
  let resolve: (value: T) => void = () => {
    throw new Error('Deferred promise is not initialized');
  };
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function challenge(key: string): FetchCaptchaResult {
  return { ok: true, challenge: { captchaKey: key, captchaImageUrl: `/captcha/${key}` } };
}

function createApi() {
  return {
    login: vi.fn<AuthApi['login']>(),
    fetchCaptcha: vi.fn<AuthApi['fetchCaptcha']>().mockResolvedValue(challenge('initial')),
    sendOtp: vi.fn<AuthApi['sendOtp']>().mockResolvedValue({ ok: true, phone: '09123334444' }),
    register: vi.fn<AuthApi['register']>().mockResolvedValue({
      ok: true,
      user: { id: '1', displayName: 'Member', phone: '09123334444' },
    }),
    forgotPassword: vi
      .fn<AuthApi['forgotPassword']>()
      .mockResolvedValue({ ok: true, phone: '09123334444' }),
    verifyPasswordOtp: vi
      .fn<AuthApi['verifyPasswordOtp']>()
      .mockResolvedValue({ ok: true, phone: '09123334444', otp: '123456' }),
    resetPassword: vi
      .fn<AuthApi['resetPassword']>()
      .mockResolvedValue({ ok: true, phone: '09123334444' }),
  };
}

type Form = ReturnType<typeof useSignupForm> | ReturnType<typeof useResetPasswordForm>;

function fill(form: Form) {
  form.setPhone('09123334444');
  form.setCaptchaInput('ABCD');
  form.setPassword('secret123');
  form.setOtp('123456');
  if ('setConfirmPassword' in form) form.setConfirmPassword('secret123');
  else form.setPasswordConfirm('secret123');
}

// Only preventDefault is consumed; no synthetic DOM event details are needed by this hook.
const submitEvent = { preventDefault() {} } as FormEvent<HTMLFormElement>;
afterEach(() => vi.useRealTimers());

for (const { name, useForm } of [
  { name: 'signup', useForm: useSignupForm },
  { name: 'reset', useForm: useResetPasswordForm },
]) {
  describe(name, () => {
    test('ignores replayed and obsolete CAPTCHA responses; clears answers only with the new image', async () => {
      const api = createApi();
      const first = deferred<FetchCaptchaResult>();
      const second = deferred<FetchCaptchaResult>();
      api.fetchCaptcha.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
      const { result } = renderHook(() => useForm({ authApi: api }), { wrapper: StrictMode });
      expect(result.current.isLoadingCaptcha).toBe(true);
      await act(async () => second.resolve(challenge('current')));
      await act(async () => first.resolve({ ok: false, code: 'network', message: 'Old failure' }));
      expect(result.current.captcha?.captchaKey).toBe('current');
      expect(result.current.errors).toEqual({});
      act(() => result.current.setCaptchaInput('answer'));

      const older = deferred<FetchCaptchaResult>();
      const latest = deferred<FetchCaptchaResult>();
      api.fetchCaptcha.mockReturnValueOnce(older.promise).mockReturnValueOnce(latest.promise);
      let olderRequest: Promise<void>;
      let latestRequest: Promise<void>;
      act(() => {
        olderRequest = result.current.refreshCaptcha();
      });
      expect(result.current.isLoadingCaptcha).toBe(true);
      expect(result.current.captchaInput).toBe('answer');
      act(() => {
        latestRequest = result.current.refreshCaptcha();
      });
      await act(async () => {
        latest.resolve(challenge('latest'));
        await latestRequest;
      });
      await act(async () => {
        older.resolve(challenge('older'));
        await olderRequest;
      });
      expect(result.current.captcha?.captchaKey).toBe('latest');
      expect(result.current.captchaInput).toBe('');
      expect(result.current.isLoadingCaptcha).toBe(false);
    });

    test('retries failed CAPTCHA loading', async () => {
      const api = createApi();
      api.fetchCaptcha.mockResolvedValueOnce({
        ok: false,
        code: 'network',
        message: 'Try captcha again',
      });
      const { result } = renderHook(() => useForm({ authApi: api }));
      await act(async () => {});
      expect(result.current.status).toBe('error');
      expect(result.current.captcha).toBeNull();
      await act(async () => result.current.refreshCaptcha());
      expect(result.current.status).toBe('idle');
      expect(result.current.captcha?.captchaKey).toBe('initial');
    });

    test('uses current callbacks, expires by wall clock, restarts on resend, and clears on failure', async () => {
      vi.useFakeTimers();
      const api = createApi();
      const pending = deferred<SendOtpResult>();
      api.sendOtp.mockReturnValueOnce(pending.promise);
      api.forgotPassword.mockReturnValueOnce(pending.promise);
      const previous = vi.fn();
      const current = vi.fn();
      const onOtpError = vi.fn();
      const { result, rerender, unmount } = renderHook(
        ({ onOtpSent }) => useForm({ authApi: api, onOtpSent, onOtpError }),
        { initialProps: { onOtpSent: previous }, wrapper: StrictMode },
      );
      await act(async () => {});
      act(() => fill(result.current));
      let request: Promise<void>;
      act(() => {
        request = result.current.handleSendOtp();
      });
      expect(result.current.isSendingOtp).toBe(true);
      rerender({ onOtpSent: current });
      await act(async () => {
        pending.resolve({ ok: true, phone: '09123334444' });
        await request;
      });
      expect(previous).not.toHaveBeenCalled();
      expect(current).toHaveBeenCalledTimes(1);
      expect(result.current.otp).toBe('');
      expect(result.current.otpSecondsLeft).toBe(300);
      act(() => vi.advanceTimersByTime(1250));
      expect(result.current.otpSecondsLeft).toBe(299);
      act(() => vi.setSystemTime(Date.now() + 300_000));
      act(() => vi.advanceTimersByTime(250));
      expect(result.current.otpSecondsLeft).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
      act(() => result.current.setOtp('654321'));
      await act(async () => result.current.handleSendOtp());
      expect(result.current.otp).toBe('');
      expect(result.current.otpSecondsLeft).toBe(300);
      api.sendOtp.mockResolvedValueOnce({ ok: false, code: 'network', message: 'SMS failed' });
      api.forgotPassword.mockResolvedValueOnce({
        ok: false,
        code: 'network',
        message: 'SMS failed',
      });
      await act(async () => result.current.handleSendOtp());
      expect(result.current.otpSecondsLeft).toBe(0);
      expect(result.current.otpSent).toBe(false);
      expect(result.current.captchaInput).toBe('');
      expect(result.current.errors.form).toBe('SMS failed');
      expect(onOtpError).toHaveBeenCalledExactlyOnceWith('SMS failed');
      expect(vi.getTimerCount()).toBe(0);
      act(() => result.current.setCaptchaInput('ABCD'));
      await act(async () => result.current.handleSendOtp());
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    test('delivers completion to the latest callback and clears the countdown immediately', async () => {
      const api = createApi();
      const pending = deferred<void>();
      if (name === 'signup')
        api.register.mockImplementationOnce(async () => {
          await pending.promise;
          return { ok: true, user: { id: '1', displayName: 'Member', phone: '09123334444' } };
        });
      else
        api.resetPassword.mockImplementationOnce(async () => {
          await pending.promise;
          return { ok: true, phone: '09123334444' };
        });
      const oldCallback = vi.fn();
      const newCallback = vi.fn();
      const { result, rerender } = renderHook(
        ({ onSuccess }) => useForm({ authApi: api, onSuccess }),
        {
          initialProps: { onSuccess: oldCallback },
        },
      );
      await act(async () => {});
      act(() => fill(result.current));
      await act(async () => result.current.handleSendOtp());
      act(() => result.current.setOtp('123456'));
      let request: Promise<void>;
      await act(async () => {
        request = result.current.handleSubmit(submitEvent);
      });
      rerender({ onSuccess: newCallback });
      await act(async () => {
        pending.resolve();
        await request;
      });
      expect(oldCallback).not.toHaveBeenCalled();
      expect(newCallback).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('success');
      expect(result.current.otpSecondsLeft).toBe(0);
    });

    test('does not notify or refresh CAPTCHA when an SMS request resolves after unmount', async () => {
      const api = createApi();
      const pending = deferred<SendOtpResult>();
      api.sendOtp.mockReturnValueOnce(pending.promise);
      api.forgotPassword.mockReturnValueOnce(pending.promise);
      const onOtpError = vi.fn();
      const { result, unmount } = renderHook(() => useForm({ authApi: api, onOtpError }));
      await act(async () => {});
      act(() => fill(result.current));
      let request: Promise<void>;
      act(() => {
        request = result.current.handleSendOtp();
      });
      const captchaCalls = api.fetchCaptcha.mock.calls.length;
      unmount();
      await act(async () => {
        pending.resolve({ ok: false, code: 'network', message: 'Late error' });
        await request;
      });
      expect(onOtpError).not.toHaveBeenCalled();
      expect(api.fetchCaptcha).toHaveBeenCalledTimes(captchaCalls);
    });

    test('does not complete or continue a submitted mutation after unmount', async () => {
      const api = createApi();
      const pending = deferred<void>();
      if (name === 'signup')
        api.register.mockImplementationOnce(async () => {
          await pending.promise;
          return { ok: true, user: { id: '1', displayName: 'Member', phone: '09123334444' } };
        });
      else
        api.verifyPasswordOtp.mockImplementationOnce(async () => {
          await pending.promise;
          return { ok: true, phone: '09123334444', otp: '123456' };
        });
      const onSuccess = vi.fn();
      const { result, unmount } = renderHook(() => useForm({ authApi: api, onSuccess }));
      await act(async () => {});
      act(() => fill(result.current));
      let request: Promise<void>;
      act(() => {
        request = result.current.handleSubmit(submitEvent);
      });
      unmount();
      await act(async () => {
        pending.resolve();
        await request;
      });
      expect(onSuccess).not.toHaveBeenCalled();
      expect(api.resetPassword).not.toHaveBeenCalled();
    });
  });
}
