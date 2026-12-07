import { authCopy } from './auth-copy';
import type { Language } from '../../../shared/config/locale';
import type { LoginCredentials, LoginFormErrors } from '../types/auth';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export const PHONE_DIGIT_LIMIT = 11;
export const MIN_PASSWORD_LENGTH = 6;

/** Normalize localized digits and strip phone formatting noise. */
export function normalizePhoneDigits(value: string): string {
  return [...value]
    .map((char) => {
      const persian = PERSIAN_DIGITS.indexOf(char);
      if (persian >= 0) return String(persian);
      const arabic = ARABIC_DIGITS.indexOf(char);
      if (arabic >= 0) return String(arabic);
      return char;
    })
    .join('')
    .replace(/[^\d+]/g, '');
}

/** Keep at most 11 phone digits after localized-digit normalization. */
export function clampPhoneInput(value: string): string {
  return normalizePhoneDigits(value)
    .replace(/^\+/, '')
    .replace(/\D/g, '')
    .slice(0, PHONE_DIGIT_LIMIT);
}

/** Show Persian numerals in the phone field when the UI language is Persian. */
export function formatPhoneForDisplay(digits: string, language: Language): string {
  if (language !== 'fa') return digits;
  return digits.replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function validateLoginCredentials(
  credentials: Pick<LoginCredentials, 'phone' | 'password'>,
  language: Language = 'en',
): LoginFormErrors {
  const errors: LoginFormErrors = {};
  const digits = clampPhoneInput(credentials.phone);
  const copy = authCopy(language);

  if (!credentials.phone.trim()) {
    errors.phone = copy.enterPhone;
  } else if (digits.length < 10 || digits.length > PHONE_DIGIT_LIMIT) {
    errors.phone = copy.invalidPhone;
  }

  if (!credentials.password) {
    errors.password = copy.enterLoginPassword;
  } else if (credentials.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = copy.passwordTooShort;
  }

  return errors;
}

export function hasLoginErrors(errors: LoginFormErrors): boolean {
  return Boolean(errors.phone || errors.password || errors.form);
}
