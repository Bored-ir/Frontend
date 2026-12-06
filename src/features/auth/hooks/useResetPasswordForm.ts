import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

import type { Language } from '../../../shared/config/locale';
import { authApi } from '../api/auth-api';
import { authCopy } from '../lib/auth-copy';
import { clampPhoneInput } from '../lib/validate-login';
import {
  hasResetPasswordErrors,
  validateResetPasswordCredentials,
  validateResetSendOtp,
} from '../lib/validate-reset-password';
import { validateSignupPassword } from '../lib/validate-signup';
import type {
  AuthApi,
  CaptchaChallenge,
  FetchCaptchaResult,
  ResetPasswordFormErrors,
  ResetPasswordFormStatus,
} from '../types/auth';

/** Client-side OTP countdown matching the Figma expiry label (5 minutes). */
export const RESET_OTP_TTL_SECONDS = 5 * 60;

export type UseResetPasswordFormOptions = {
  authApi?: AuthApi;
  language?: Language;
  onSuccess?: (phone: string) => void;
  onOtpSent?: () => void;
  onOtpError?: (message: string) => void;
};

export function useResetPasswordForm(options: UseResetPasswordFormOptions = {}) {
  const api = options.authApi ?? authApi;
  const language = options.language ?? 'en';
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const [phone, setPhoneState] = useState('');
  const [password, setPasswordState] = useState('');
  const [passwordConfirm, setPasswordConfirmState] = useState('');
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null);
  const [captchaInput, setCaptchaInput] = useState('');
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState<ResetPasswordFormErrors>({});
  const [status, setStatus] = useState<ResetPasswordFormStatus>('loading_captcha');
  const [otpSent, setOtpSent] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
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

      if (passwordConfirm) {
        if (passwordConfirm !== value)
          next.passwordConfirm = authCopy(language).passwordsDoNotMatch;
        else delete next.passwordConfirm;
      }

      return next;
    });
  }

  function setPasswordConfirm(value: string) {
    setPasswordConfirmState(value);
    setErrors((current) => {
      const next = { ...current };
      if (!value) {
        delete next.passwordConfirm;
      } else if (value !== password) {
        next.passwordConfirm = authCopy(language).passwordsDoNotMatch;
      } else {
        delete next.passwordConfirm;
      }
      return next;
    });
  }

  // Derived while rendering so visible field errors always match the active language and the
  // current input, without storing a second copy of them in state.
  const displayErrors = ((): ResetPasswordFormErrors => {
    if (!errors.password && !errors.passwordConfirm) return errors;
    const next = { ...errors };
    if (password) {
      const passwordError = validateSignupPassword(password, language);
      if (passwordError) next.password = passwordError;
      else delete next.password;
    }
    if (passwordConfirm) {
      if (passwordConfirm !== password)
        next.passwordConfirm = authCopy(language).passwordsDoNotMatch;
      else delete next.passwordConfirm;
    }
    return next;
  })();

  const applyCaptcha = useCallback((result: FetchCaptchaResult, mode: 'blocking' | 'quiet') => {
    if (!result.ok) {
      setCaptcha(null);
      setCaptchaInput('');
      setStatus('error');
      // Avoid form toast for captcha load failures; the field shows unavailable state.
      return;
    }
    setCaptcha(result.challenge);
    setCaptchaInput('');
    if (mode === 'blocking') setStatus('idle');
  }, []);

  async function loadCaptcha(mode: 'blocking' | 'quiet' = 'blocking') {
    const requestId = ++captchaRequestId.current;
    if (mode === 'blocking') setStatus('loading_captcha');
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
    const copy = authCopy(language);
    const nextErrors = validateResetSendOtp(phone, captchaInput, language);
    if (nextErrors.phone || nextErrors.captcha || !captcha) {
      setErrors({
        ...nextErrors,
        ...(nextErrors.captcha || captcha ? {} : { captcha: copy.refreshCaptcha }),
      });
      setStatus('error');
      return;
    }

    setErrors({});
    setStatus('sending_otp');

    // OpenAPI forgot body is phone-only; captcha is required in UI (Figma) before send.
    const result = await api.forgotPassword({ phone });

    if (!result.ok) {
      setStatus('error');
      setErrors({ form: result.message });
      setOtp('');
      setOtpSent(false);
      setOtpExpiresAt(null);
      optionsRef.current.onOtpError?.(result.message);
      await loadCaptcha('quiet');
      return;
    }

    setOtp('');
    setOtpSent(true);
    setOtpExpiresAt(Date.now() + RESET_OTP_TTL_SECONDS * 1000);
    setOtpSecondsLeft(RESET_OTP_TTL_SECONDS);
    setStatus('idle');
    optionsRef.current.onOtpSent?.();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateResetPasswordCredentials(
      {
        phone,
        password,
        passwordConfirm,
        otp,
        captchaInput,
      },
      language,
    );
    if (hasResetPasswordErrors(nextErrors)) {
      setErrors(nextErrors);
      setStatus('error');
      return;
    }

    setErrors({});
    setStatus('submitting');

    const verifyResult = await api.verifyPasswordOtp({ phone, otp });
    if (!verifyResult.ok) {
      setStatus('error');
      setErrors({ form: verifyResult.message });
      setOtp('');
      setOtpSent(false);
      setOtpExpiresAt(null);
      await loadCaptcha('quiet');
      return;
    }

    const resetResult = await api.resetPassword({ phone, password, passwordConfirm });
    if (!resetResult.ok) {
      setStatus('error');
      setErrors({ form: resetResult.message });
      await loadCaptcha('quiet');
      return;
    }

    setStatus('success');
    setOtpExpiresAt(null);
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
    otpSecondsLeft: otpExpiresAt === null ? 0 : otpSecondsLeft,
    errors: displayErrors,
    status,
    isSubmitting: status === 'submitting',
    isSendingOtp: status === 'sending_otp',
    isLoadingCaptcha: status === 'loading_captcha',
    handleSendOtp,
    handleSubmit,
  };
}
