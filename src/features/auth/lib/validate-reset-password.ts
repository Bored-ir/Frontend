import type { Language } from '../../../shared/config/locale';
import type { ResetPasswordCredentials, ResetPasswordFormErrors } from '../types/auth';
import { authCopy } from './auth-copy';
import { normalizePhoneDigits } from './validate-login';
import {
  normalizeOtpDigits,
  validateCaptchaInput,
  validateSignupPassword,
  validateSignupPhone,
} from './validate-signup';

export function validateResetPasswordCredentials(
  credentials: ResetPasswordCredentials & {
    captchaInput: string;
    otp: string;
    requireCaptcha?: boolean;
  },
  language: Language = 'en',
): ResetPasswordFormErrors {
  const errors: ResetPasswordFormErrors = {};
  const copy = authCopy(language);
  const phoneError = validateSignupPhone(credentials.phone, language);
  const captchaError =
    credentials.requireCaptcha === false
      ? undefined
      : validateCaptchaInput(credentials.captchaInput, language);
  const otp = normalizeOtpDigits(credentials.otp);

  if (phoneError) errors.phone = phoneError;
  if (captchaError) errors.captcha = captchaError;

  if (!otp) {
    errors.otp = copy.enterOtp;
  } else if (otp.length !== 6) {
    errors.otp = copy.enterAllOtp;
  }

  if (!credentials.password) {
    errors.password = copy.enterNewPassword;
  } else {
    const passwordError = validateSignupPassword(credentials.password, language);
    if (passwordError) errors.password = passwordError;
  }

  if (!credentials.passwordConfirm) {
    errors.passwordConfirm = copy.confirmYourNewPassword;
  } else if (credentials.passwordConfirm !== credentials.password) {
    errors.passwordConfirm = copy.passwordsDoNotMatch;
  }

  return errors;
}

export function validateResetSendOtp(
  phone: string,
  captchaInput: string,
  language: Language = 'en',
): Pick<ResetPasswordFormErrors, 'phone' | 'captcha'> {
  const errors: Pick<ResetPasswordFormErrors, 'phone' | 'captcha'> = {};
  const phoneError = validateSignupPhone(phone, language);
  const captchaError = validateCaptchaInput(captchaInput, language);
  if (phoneError) errors.phone = phoneError;
  if (captchaError) errors.captcha = captchaError;
  return errors;
}

export function hasResetPasswordErrors(errors: ResetPasswordFormErrors): boolean {
  return Boolean(
    errors.phone ||
    errors.captcha ||
    errors.otp ||
    errors.password ||
    errors.passwordConfirm ||
    errors.form,
  );
}

export function formatOtpExpiry(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = String(Math.floor(clamped / 60)).padStart(2, '0');
  const seconds = String(clamped % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export { normalizePhoneDigits, normalizeOtpDigits };
