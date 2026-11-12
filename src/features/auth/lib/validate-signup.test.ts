import { expect, test } from 'vitest';

import {
  hasSignupErrors,
  normalizeOtpDigits,
  validateCaptchaInput,
  validateSignupCredentials,
} from './validate-signup';

test('requires matching passwords, captcha input, and 6-digit otp', () => {
  const errors = validateSignupCredentials({
    phone: '09123334444',
    password: 'secret12',
    confirmPassword: 'secret99',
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
    password: 'secret12',
    confirmPassword: 'secret12',
    otp: '123456',
    captchaInput: '7KG2P',
  });
  expect(errors).toEqual({});
});

test('normalizes otp and requires captcha text', () => {
  expect(normalizeOtpDigits('12 34 56')).toBe('123456');
  expect(validateCaptchaInput('')).toMatch(/captcha/i);
  expect(validateCaptchaInput(' ab ')).toBeUndefined();
});
