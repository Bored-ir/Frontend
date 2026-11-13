import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';

import { authApi } from '../api/auth-api';
import { OTP_TTL_SECONDS } from '../lib/otp-expiry';
import {
  hasSignupErrors,
  validateCaptchaInput,
  validateSignupCredentials,
  validateSignupPhone,
} from '../lib/validate-signup';
import type {
  AuthApi,
  AuthUser,
  CaptchaChallenge,
  SignupFormErrors,
  SignupFormStatus,
} from '../types/auth';

export type UseSignupFormOptions = {
  authApi?: AuthApi;
  onSuccess?: (user: AuthUser) => void;
  onOtpSent?: () => void;
  onOtpError?: (message: string) => void;
};

export function useSignupForm(options: UseSignupFormOptions = {}) {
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
  const [confirmPassword, setConfirmPassword] = useState('');
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState<SignupFormErrors>({});
  const [status, setStatus] = useState<SignupFormStatus>('loading_captcha');
  const [user, setUser] = useState<AuthUser | null>(null);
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

        // Replace challenge and clear the answer only when a new image is ready.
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
    const phoneError = validateSignupPhone(phone);
    const captchaError = validateCaptchaInput(captchaInput);
    if (phoneError || captchaError || !captcha) {
      setErrors({
        ...(phoneError ? { phone: phoneError } : {}),
        ...(captchaError || !captcha
          ? { captcha: captchaError ?? 'Refresh the captcha and try again.' }
          : {}),
      });
      setStatus('error');
      return;
    }

    const activeCaptcha = captcha;
    const activeCaptchaValue = captchaInput;
    setErrors({});
    setStatus('sending_otp');

    const requestLifecycle = lifecycleId.current;
    const result = await api.sendOtp({
      phone,
      captchaKey: activeCaptcha.captchaKey,
      captchaValue: activeCaptchaValue,
    });
    if (requestLifecycle !== lifecycleId.current) return;

    if (!result.ok) {
      setStatus('error');
      setErrors({ form: result.message });
      setOtp('');
      setOtpSent(false);
      setOtpCountdown(null);
      optionsRef.current.onOtpError?.(result.message);
      // One-time server captcha — refresh image after failure only.
      await loadCaptcha('quiet');
      return;
    }

    // Fresh SMS code — clear any previous 6-digit entry.
    setOtp('');
    setOtpSent(true);
    const observedAt = Date.now();
    setOtpCountdown({ expiresAt: observedAt + OTP_TTL_SECONDS * 1000, observedAt });
    setStatus('idle');
    optionsRef.current.onOtpSent?.();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateSignupCredentials({
      phone,
      password,
      confirmPassword,
      otp,
      captchaInput,
    });
    if (hasSignupErrors(nextErrors)) {
      setErrors(nextErrors);
      setStatus('error');
      setUser(null);
      return;
    }

    setErrors({});
    setStatus('submitting');
    setUser(null);

    const requestLifecycle = lifecycleId.current;
    const result = await api.register({ phone, password, confirmPassword, otp });
    if (requestLifecycle !== lifecycleId.current) return;
    if (!result.ok) {
      setStatus('error');
      setErrors({ form: result.message });
      // Wrong/expired OTP — clear digits so the user can request SMS again.
      setOtp('');
      setOtpSent(false);
      setOtpCountdown(null);
      await loadCaptcha('quiet');
      return;
    }

    setStatus('success');
    setUser(result.user);
    setOtpCountdown(null);
    optionsRef.current.onSuccess?.(result.user);
  }

  return {
    phone,
    setPhone,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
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
    user,
    isSubmitting: status === 'submitting',
    isSendingOtp: status === 'sending_otp',
    isLoadingCaptcha: status === 'loading_captcha',
    handleSendOtp,
    handleSubmit,
  };
}
