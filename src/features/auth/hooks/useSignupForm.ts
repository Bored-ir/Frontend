import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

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
  FetchCaptchaResult,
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
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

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
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const captchaRequestId = useRef(0);

  const applyCaptcha = useCallback((result: FetchCaptchaResult, mode: 'blocking' | 'quiet') => {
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
  }, []);

  async function loadCaptcha(mode: 'blocking' | 'quiet' = 'blocking') {
    const requestId = ++captchaRequestId.current;
    const result = await api.fetchCaptcha();
    if (requestId === captchaRequestId.current) applyCaptcha(result, mode);
  }

  useEffect(() => {
    const requestId = ++captchaRequestId.current;
    void api.fetchCaptcha().then((result) => {
      if (requestId === captchaRequestId.current) applyCaptcha(result, 'blocking');
    });
    return () => {
      captchaRequestId.current += 1;
    };
  }, [api, applyCaptcha]);

  useEffect(() => {
    if (otpExpiresAt === null) return;

    const expiresAt = otpExpiresAt;

    function tick() {
      const left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setOtpSecondsLeft(left);
      if (left <= 0) setOtpExpiresAt(null);
    }

    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [otpExpiresAt]);

  async function refreshCaptcha() {
    setStatus('loading_captcha');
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

    const result = await api.sendOtp({
      phone,
      captchaKey: activeCaptcha.captchaKey,
      captchaValue: activeCaptchaValue,
    });

    if (!result.ok) {
      setStatus('error');
      setErrors({ form: result.message });
      setOtp('');
      setOtpSent(false);
      setOtpExpiresAt(null);
      optionsRef.current.onOtpError?.(result.message);
      // One-time server captcha — refresh image after failure only.
      await loadCaptcha('quiet');
      return;
    }

    // Fresh SMS code — clear any previous 6-digit entry.
    setOtp('');
    setOtpSent(true);
    setOtpExpiresAt(Date.now() + OTP_TTL_SECONDS * 1000);
    setOtpSecondsLeft(OTP_TTL_SECONDS);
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

    const result = await api.register({ phone, password, confirmPassword, otp });
    if (!result.ok) {
      setStatus('error');
      setErrors({ form: result.message });
      // Wrong/expired OTP — clear digits so the user can request SMS again.
      setOtp('');
      setOtpSent(false);
      setOtpExpiresAt(null);
      await loadCaptcha('quiet');
      return;
    }

    setStatus('success');
    setUser(result.user);
    setOtpExpiresAt(null);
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
    otpSecondsLeft: otpExpiresAt === null ? 0 : otpSecondsLeft,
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
