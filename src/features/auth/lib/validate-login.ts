import type { LoginCredentials, LoginFormErrors } from '../types/auth';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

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

export function validateLoginCredentials(
  credentials: Pick<LoginCredentials, 'phone' | 'password'>,
): LoginFormErrors {
  const errors: LoginFormErrors = {};
  const digits = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');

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

  return errors;
}

export function hasLoginErrors(errors: LoginFormErrors): boolean {
  return Boolean(errors.phone || errors.password || errors.form);
}
