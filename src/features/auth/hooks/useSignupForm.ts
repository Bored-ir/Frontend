import { useEffect, useRef, useState, type FormEvent } from 'react';

import type { Language } from '../../../shared/config/locale';
import { authApi } from '../api/auth-api';
import { authCopy } from '../lib/auth-copy';
import { OTP_TTL_SECONDS } from '../lib/otp-expiry';
import { clampPhoneInput } from '../lib/validate-login';
import {
  hasSignupErrors,
  validateCaptchaInput,
  validateSignupCredentials,
  validateSignupPassword,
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
  language?: Language;
  onSuccess?: (user: AuthUser) => void;
  onOtpSent?: () => void;
  onOtpError?: (message: string) => void;
};

export function useSignupForm(options: UseSignupFormOptions = {}) {
  const api = options.authApi ?? authApi;
  const language = options.language ?? 'en';
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const [phone, setPhoneState] = useState('');
  const [password, setPasswordState] = useState('');
  const [confirmPassword, setConfirmPasswordState] = useState('');
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState<SignupFormErrors>({});
  const [status, setStatus] = useState<SignupFormStatus>('loading_captcha');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const captchaRequestId = useRef(0);

  function setPhone(value: string) {
    setPhoneState(clampPhoneInput(value));
  }

  function setPassword(value: string) {
    setPasswordState(value);
    setErrors((current) => {
      const next = { ...current };
      const passwordError = validateSignupPassword(value, language);
      if (passwordError) next.password = passwordError;
      else delete next.password;

      if (confirmPassword) {
        if (confirmPassword !== value)
          next.confirmPassword = authCopy(language).passwordsDoNotMatch;
        else delete next.confirmPassword;
      }

      return next;
    });
  }

  function setConfirmPassword(value: string) {
    setConfirmPasswordState(value);
    setErrors((current) => {
      const next = { ...current };
      if (!value) {
        delete next.confirmPassword;
      } else if (value !== password) {
        next.confirmPassword = authCopy(language).passwordsDoNotMatch;
      } else {
        delete next.confirmPassword;
      }
      return next;
    });
  }

  // Derived while rendering so visible field errors always match the active language and the
  // current input, without storing a second copy of them in state.
  const displayErrors = ((): SignupFormErrors => {
    if (!errors.password && !errors.confirmPassword) return errors;
    const next = { ...errors };
    if (password) {
      const passwordError = validateSignupPassword(password, language);
      if (passwordError) next.password = passwordError;
      else delete next.password;
    }
    if (confirmPassword) {
      if (confirmPassword !== password)
        next.confirmPassword = authCopy(language).passwordsDoNotMatch;
      else delete next.confirmPassword;
    }
    return next;
  })();

  async function loadCaptcha(mode: 'blocking' | 'quiet' = 'blocking') {
    const requestId = captchaRequestId.current + 1;
    captchaRequestId.current = requestId;

    if (mode === 'blocking') setStatus('loading_captcha');

    const result = await api.fetchCaptcha();
    if (requestId !== captchaRequestId.current) return;

    if (!result.ok) {
      setCaptcha(null);
      setCaptchaInput('');
      setStatus('error');
      // Do not set errors.form — that drives the "sign-up failed" toast. The captcha
      // field already shows an unavailable state; keep submit/OTP failures for toasts.
      return;
    }

    // Replace challenge and clear the answer only when a new image is ready.
    setCaptcha(result.challenge);
    setCaptchaInput('');
    if (mode === 'blocking') setStatus('idle');
  }

  useEffect(() => {
    // Mount-once captcha fetch; async work updates state after the effect returns.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional initial load
    void loadCaptcha('blocking');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-once fetch
  }, []);

  useEffect(() => {
    if (otpExpiresAt === null) return;

    const expiresAt = otpExpiresAt;
    const id = window.setInterval(() => {
      const stamp = Date.now();
      setNowMs(stamp);
      if (stamp >= expiresAt) setOtpExpiresAt(null);
    }, 250);

    return () => window.clearInterval(id);
  }, [otpExpiresAt]);

  async function refreshCaptcha() {
    await loadCaptcha('blocking');
  }

  async function handleSendOtp() {
    const copy = authCopy(language);
    const phoneError = validateSignupPhone(phone, language);
    const captchaError = validateCaptchaInput(captchaInput, language);
    const passwordError = validateSignupPassword(password, language);
    const confirmError =
      confirmPassword && confirmPassword !== password ? copy.passwordsDoNotMatch : undefined;
    if (phoneError || captchaError || !captcha) {
      setErrors({
        ...(passwordError ? { password: passwordError } : {}),
        ...(confirmError ? { confirmPassword: confirmError } : {}),
        ...(phoneError ? { phone: phoneError } : {}),
        ...(captchaError || !captcha ? { captcha: captchaError ?? copy.refreshCaptcha } : {}),
      });
      setStatus('error');
      return;
    }

    const activeCaptcha = captcha;
    const activeCaptchaValue = captchaInput;
    setErrors({
      ...(passwordError ? { password: passwordError } : {}),
      ...(confirmError ? { confirmPassword: confirmError } : {}),
    });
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
    setNowMs(Date.now());
    setStatus('idle');
    optionsRef.current.onOtpSent?.();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateSignupCredentials(
      {
        phone,
        password,
        confirmPassword,
        otp,
        captchaInput,
      },
      language,
    );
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
      if (result.field) {
        setErrors({ [result.field]: result.message });
      } else {
        setErrors({ form: result.message });
      }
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

  const otpSecondsLeft =
    otpExpiresAt === null ? 0 : Math.max(0, Math.ceil((otpExpiresAt - nowMs) / 1000));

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
    errors: displayErrors,
    status,
    user,
    isSubmitting: status === 'submitting',
    isSendingOtp: status === 'sending_otp',
    isLoadingCaptcha: status === 'loading_captcha',
    handleSendOtp,
    handleSubmit,
  };
}
