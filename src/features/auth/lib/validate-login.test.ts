import { expect, test } from 'vitest';

import { hasLoginErrors, normalizePhoneDigits, validateLoginCredentials } from './validate-login';

test('normalizes Persian digits in phone numbers', () => {
  expect(normalizePhoneDigits('۰۹۱۲۰۰۰۰۰۰۰')).toBe('09120000000');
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
