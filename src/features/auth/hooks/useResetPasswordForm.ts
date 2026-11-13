import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';

import { authApi } from '../api/auth-api';
import {
  hasResetPasswordErrors,
  validateResetPasswordCredentials,
  validateResetSendOtp,
} from '../lib/validate-reset-password';
import type {
  AuthApi,
  CaptchaChallenge,
  ResetPasswordFormErrors,
  ResetPasswordFormStatus,
} from '../types/auth';

/** Client-side OTP countdown matching the Figma expiry label (5 minutes). */
export const RESET_OTP_TTL_SECONDS = 5 * 60;

export type UseResetPasswordFormOptions = {
  authApi?: AuthApi;
  onSuccess?: (phone: string) => void;
  onOtpSent?: () => void;
  onOtpError?: (message: string) => void;
};

export function useResetPasswordForm(options: UseResetPasswordFormOptions = {}) {
  const api = options.authApi ?? authApi;
  const optionsRef = useRef(options);
  useLayoutEffect(() => {
    optionsRef.current = options;
  }, [options]);

  // Invalidate pending mutations on unmount, including Strict Mode effect replay.
  const lifecycleId = useRef(0);
  useEffect(
    () => () => {
      lifecycleId.current += 1;
    },
    [],
  );

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState<ResetPasswordFormErrors>({});
  const [status, setStatus] = useState<ResetPasswordFormStatus>('loading_captcha');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState<{
    expiresAt: number;
    observedAt: number;
  } | null>(null);
  const otpExpiresAt = otpCountdown?.expiresAt;
  const otpSecondsLeft = otpCountdown
    ? Math.max(0, Math.ceil((otpCountdown.expiresAt - otpCountdown.observedAt) / 1000))
    : 0;
  const captchaRequestId = useRef(0);

  const requestCaptcha = useCallback(
    (mode: 'blocking' | 'quiet') => {
      const requestId = captchaRequestId.current + 1;
      captchaRequestId.current = requestId;

      return api.fetchCaptcha().then((result) => {
        if (requestId !== captchaRequestId.current) return;

        if (!result.ok) {
          setCaptcha(null);
          setCaptchaInput('');
          setStatus('error');
          setErrors({ form: result.message });
          return;
        }

        setCaptcha(result.challenge);
        setCaptchaInput('');
        if (mode === 'blocking') setStatus('idle');
      });
    },
    [api],
  );

  useEffect(() => {
    // Loading is the initial state; only the asynchronous response updates it.
    void requestCaptcha('blocking');
    return () => {
      captchaRequestId.current += 1;
    };
  }, [requestCaptcha]);

  useEffect(() => {
    if (otpExpiresAt === undefined) return;
    const id = window.setInterval(() => {
      const observedAt = Date.now();
      setOtpCountdown(observedAt < otpExpiresAt ? { expiresAt: otpExpiresAt, observedAt } : null);
      if (observedAt >= otpExpiresAt) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [otpExpiresAt]);

  async function loadCaptcha(mode: 'blocking' | 'quiet') {
    if (mode === 'blocking') setStatus('loading_captcha');
    await requestCaptcha(mode);
  }

  async function refreshCaptcha() {
    await loadCaptcha('blocking');
  }

  async function handleSendOtp() {
    const nextErrors = validateResetSendOtp(phone, captchaInput);
    if (nextErrors.phone || nextErrors.captcha || !captcha) {
      setErrors({
        ...nextErrors,
        ...(nextErrors.captcha || captcha ? {} : { captcha: 'Refresh the captcha and try again.' }),
      });
      setStatus('error');
      return;
    }

    setErrors({});
    setStatus('sending_otp');

    // OpenAPI forgot body is phone-only; captcha is required in UI (Figma) before send.
    const requestLifecycle = lifecycleId.current;
    const result = await api.forgotPassword({ phone });
    if (requestLifecycle !== lifecycleId.current) return;

    if (!result.ok) {
      setStatus('error');
      setErrors({ form: result.message });
      setOtp('');
      setOtpSent(false);
      setOtpCountdown(null);
      optionsRef.current.onOtpError?.(result.message);
      await loadCaptcha('quiet');
      return;
    }

    setOtp('');
    setOtpSent(true);
    const observedAt = Date.now();
    setOtpCountdown({ expiresAt: observedAt + RESET_OTP_TTL_SECONDS * 1000, observedAt });
    setStatus('idle');
    optionsRef.current.onOtpSent?.();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateResetPasswordCredentials({
      phone,
      password,
      passwordConfirm,
      otp,
      captchaInput,
    });
    if (hasResetPasswordErrors(nextErrors)) {
      setErrors(nextErrors);
      setStatus('error');
      return;
    }

    setErrors({});
    setStatus('submitting');

    const requestLifecycle = lifecycleId.current;
    const verifyResult = await api.verifyPasswordOtp({ phone, otp });
    if (requestLifecycle !== lifecycleId.current) return;
    if (!verifyResult.ok) {
      setStatus('error');
      setErrors({ form: verifyResult.message });
      setOtp('');
      setOtpSent(false);
      setOtpCountdown(null);
      await loadCaptcha('quiet');
      return;
    }

    const resetResult = await api.resetPassword({ phone, password, passwordConfirm });
    if (requestLifecycle !== lifecycleId.current) return;
    if (!resetResult.ok) {
      setStatus('error');
      setErrors({ form: resetResult.message });
      await loadCaptcha('quiet');
      return;
    }

    setStatus('success');
    setOtpCountdown(null);
    optionsRef.current.onSuccess?.(resetResult.phone);
  }

  return {
    phone,
    setPhone,
    password,
    setPassword,
    passwordConfirm,
    setPasswordConfirm,
    captcha,
    captchaInput,
    setCaptchaInput,
    refreshCaptcha,
    otp,
    setOtp,
    otpSent,
    otpSecondsLeft,
    errors,
    status,
    isSubmitting: status === 'submitting',
    isSendingOtp: status === 'sending_otp',
    isLoadingCaptcha: status === 'loading_captcha',
    handleSendOtp,
    handleSubmit,
  };
}
