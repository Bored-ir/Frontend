import { expect, test } from 'vitest';

import {
  clampPhoneInput,
  formatPhoneForDisplay,
  hasLoginErrors,
  normalizePhoneDigits,
  validateLoginCredentials,
} from './validate-login';

test('normalizes Persian digits in phone numbers', () => {
  expect(normalizePhoneDigits('۰۹۱۲۰۰۰۰۰۰۰')).toBe('09120000000');
});

test('clamps phone input to 11 digits', () => {
  expect(clampPhoneInput('091234567890123')).toBe('09123456789');
  expect(clampPhoneInput('۰۹۱۲۳۴۵۶۷۸۹۰')).toBe('09123456789');
  expect(clampPhoneInput('0912 345 6789')).toBe('09123456789');
});

test('formats phone digits for Persian display', () => {
  expect(formatPhoneForDisplay('09123456789', 'fa')).toBe('۰۹۱۲۳۴۵۶۷۸۹');
  expect(formatPhoneForDisplay('09123456789', 'en')).toBe('09123456789');
});

test('rejects short phones and short passwords', () => {
  const errors = validateLoginCredentials({ phone: '123', password: 'abc' });
  expect(errors.phone).toBeTruthy();
  expect(errors.password).toBeTruthy();
  expect(hasLoginErrors(errors)).toBe(true);
});

test('accepts a complete phone and password pair', () => {
  const errors = validateLoginCredentials({
    phone: '0912 000 0000',
    password: 'karboard',
  });
  expect(errors).toEqual({});
  expect(hasLoginErrors(errors)).toBe(false);
});
