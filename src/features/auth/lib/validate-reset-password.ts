import { normalizePhoneDigits } from './validate-login';
import { normalizeOtpDigits, validateCaptchaInput, validateSignupPhone } from './validate-signup';
import type { ResetPasswordCredentials, ResetPasswordFormErrors } from '../types/auth';

const MIN_RESET_PASSWORD_LENGTH = 8;

export function validateResetPasswordCredentials(
  credentials: ResetPasswordCredentials & { captchaInput: string; otp: string },
): ResetPasswordFormErrors {
  const errors: ResetPasswordFormErrors = {};
  const phoneError = validateSignupPhone(credentials.phone);
  const captchaError = validateCaptchaInput(credentials.captchaInput);
  const otp = normalizeOtpDigits(credentials.otp);

  if (phoneError) errors.phone = phoneError;
  if (captchaError) errors.captcha = captchaError;

  if (!otp) {
    errors.otp = 'Enter the 6-digit SMS code.';
  } else if (otp.length !== 6) {
    errors.otp = 'Enter all 6 digits of the SMS code.';
  }

  if (!credentials.password) {
    errors.password = 'Enter your new password.';
  } else if (credentials.password.length < MIN_RESET_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_RESET_PASSWORD_LENGTH} characters.`;
  }

  if (!credentials.passwordConfirm) {
    errors.passwordConfirm = 'Confirm your new password.';
  } else if (credentials.passwordConfirm !== credentials.password) {
    errors.passwordConfirm = 'Passwords do not match.';
  }

  return errors;
}

export function validateResetSendOtp(
  phone: string,
  captchaInput: string,
): Pick<ResetPasswordFormErrors, 'phone' | 'captcha'> {
  const errors: Pick<ResetPasswordFormErrors, 'phone' | 'captcha'> = {};
  const phoneError = validateSignupPhone(phone);
  const captchaError = validateCaptchaInput(captchaInput);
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
