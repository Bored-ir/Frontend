import { expect, test } from 'vitest';

import {
  hasSignupErrors,
  normalizeOtpDigits,
  validateCaptchaInput,
  validateSignupCredentials,
  validateSignupPassword,
} from './validate-signup';

test('requires matching passwords, captcha input, and 6-digit otp', () => {
  const errors = validateSignupCredentials({
    phone: '09123334444',
    password: 'Secret12!',
    confirmPassword: 'Secret99!',
    otp: '12',
    captchaInput: '',
  });
  expect(errors.confirmPassword).toMatch(/match/i);
  expect(errors.captcha).toMatch(/captcha/i);
  expect(errors.otp).toMatch(/6/i);
  expect(hasSignupErrors(errors)).toBe(true);
});

test('accepts valid signup credentials before API checks', () => {
  const errors = validateSignupCredentials({
    phone: '09123334444',
    password: 'Secret12!',
    confirmPassword: 'Secret12!',
    otp: '123456',
    captchaInput: '7KG2P',
  });
  expect(errors).toEqual({});
});

test('reports password complexity rules without waiting for submit', () => {
  expect(validateSignupPassword('')).toBeUndefined();
  expect(validateSignupPassword('abc')).toMatch(/uppercase, lowercase, number, and special/i);
  expect(validateSignupPassword('Password1')).toMatch(/uppercase, lowercase, number, and special/i);
  expect(validateSignupPassword('Aa1aaaaa')).toMatch(/uppercase, lowercase, number, and special/i);
  expect(validateSignupPassword('Secret12!')).toBeUndefined();
});

test('normalizes otp and requires captcha text', () => {
  expect(normalizeOtpDigits('12 34 56')).toBe('123456');
  expect(validateCaptchaInput('')).toMatch(/captcha/i);
  expect(validateCaptchaInput(' ab ')).toBeUndefined();
});
