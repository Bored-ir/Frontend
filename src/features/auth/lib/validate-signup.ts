import { normalizePhoneDigits } from './validate-login';
import type { RegisterCredentials, SignupFormErrors } from '../types/auth';

export function normalizeOtpDigits(value: string): string {
  return normalizePhoneDigits(value).replace(/\D/g, '').slice(0, 6);
}

export function validateSignupCredentials(
  credentials: RegisterCredentials & { captchaInput: string },
): SignupFormErrors {
  const errors: SignupFormErrors = {};
  const digits = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
  const otp = normalizeOtpDigits(credentials.otp);

  if (!credentials.phone.trim()) {
    errors.phone = 'Enter your phone number.';
  } else if (digits.length < 10) {
    errors.phone = 'Enter a valid phone number with at least 10 digits.';
  }

  if (!credentials.password) {
    errors.password = 'Enter your password.';
  } else if (credentials.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (!credentials.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (credentials.confirmPassword !== credentials.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!credentials.captchaInput.trim()) {
    errors.captcha = 'Enter the captcha code.';
  }

  if (!otp) {
    errors.otp = 'Enter the 6-digit SMS code.';
  } else if (otp.length !== 6) {
    errors.otp = 'Enter all 6 digits of the SMS code.';
  }

  return errors;
}

export function validateSignupPhone(phone: string): string | undefined {
  const digits = normalizePhoneDigits(phone).replace(/^\+/, '');
  if (!phone.trim()) return 'Enter your phone number.';
  if (digits.length < 10) return 'Enter a valid phone number with at least 10 digits.';
  return undefined;
}

/** Captcha answer is verified by the API; client only requires a non-empty value. */
export function validateCaptchaInput(input: string): string | undefined {
  if (!input.trim()) return 'Enter the captcha code.';
  return undefined;
}

export function hasSignupErrors(errors: SignupFormErrors): boolean {
  return Boolean(
    errors.phone ||
      errors.password ||
      errors.confirmPassword ||
      errors.captcha ||
      errors.otp ||
      errors.form,
  );
}
