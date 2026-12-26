import type { Language } from '../../../shared/config/locale';
import type { RegisterCredentials, SignupFormErrors } from '../types/auth';
import { authCopy } from './auth-copy';
import { clampPhoneInput, normalizePhoneDigits, PHONE_DIGIT_LIMIT } from './validate-login';

/** Observed KarBoard register password policy from live API `password` field errors. */
export const SIGNUP_PASSWORD_MIN_LENGTH = 8;
export const SIGNUP_PASSWORD_RULE_MESSAGE =
  'Password must contain at least 8 characters including uppercase, lowercase, number, and special character.';

const HAS_UPPERCASE = /[A-Z]/;
const HAS_LOWERCASE = /[a-z]/;
const HAS_NUMBER = /\d/;
const HAS_SPECIAL = /[^A-Za-z0-9]/;

export function normalizeOtpDigits(value: string): string {
  return normalizePhoneDigits(value).replace(/\D/g, '').slice(0, 6);
}

/** Live password rules for the signup field; empty values are checked on submit. */
export function validateSignupPassword(
  password: string,
  language: Language = 'en',
): string | undefined {
  if (!password) return undefined;
  if (
    password.length < SIGNUP_PASSWORD_MIN_LENGTH ||
    !HAS_UPPERCASE.test(password) ||
    !HAS_LOWERCASE.test(password) ||
    !HAS_NUMBER.test(password) ||
    !HAS_SPECIAL.test(password)
  ) {
    return authCopy(language).passwordRule;
  }
  return undefined;
}

export function validateSignupCredentials(
  credentials: RegisterCredentials & { captchaInput: string; requireCaptcha?: boolean },
  language: Language = 'en',
): SignupFormErrors {
  const errors: SignupFormErrors = {};
  const digits = clampPhoneInput(credentials.phone);
  const otp = normalizeOtpDigits(credentials.otp);
  const copy = authCopy(language);

  if (!credentials.phone.trim()) {
    errors.phone = copy.enterPhone;
  } else if (digits.length < 10 || digits.length > PHONE_DIGIT_LIMIT) {
    errors.phone = copy.invalidPhone;
  }

  if (!credentials.password) {
    errors.password = copy.enterPassword;
  } else {
    const passwordError = validateSignupPassword(credentials.password, language);
    if (passwordError) errors.password = passwordError;
  }

  if (!credentials.confirmPassword) {
    errors.confirmPassword = copy.confirmYourPassword;
  } else if (credentials.confirmPassword !== credentials.password) {
    errors.confirmPassword = copy.passwordsDoNotMatch;
  }

  if (credentials.requireCaptcha !== false && !credentials.captchaInput.trim()) {
    errors.captcha = copy.enterCaptcha;
  }

  if (!otp) {
    errors.otp = copy.enterOtp;
  } else if (otp.length !== 6) {
    errors.otp = copy.enterAllOtp;
  }

  return errors;
}

export function validateSignupPhone(phone: string, language: Language = 'en'): string | undefined {
  const digits = clampPhoneInput(phone);
  const copy = authCopy(language);
  if (!phone.trim()) return copy.enterPhone;
  if (digits.length < 10 || digits.length > PHONE_DIGIT_LIMIT) return copy.invalidPhone;
  return undefined;
}

/** Captcha answer is verified by the API; client only requires a non-empty value. */
export function validateCaptchaInput(input: string, language: Language = 'en'): string | undefined {
  if (!input.trim()) return authCopy(language).enterCaptcha;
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
