import { expect, test } from 'vitest';

import {
  formatOtpExpiry,
  hasResetPasswordErrors,
  validateResetPasswordCredentials,
  validateResetSendOtp,
} from './validate-reset-password';

test('requires phone, captcha, otp, and matching passwords of at least 8 chars', () => {
  const errors = validateResetPasswordCredentials({
    phone: '',
    password: 'short',
    passwordConfirm: '',
    otp: '',
    captchaInput: '',
  });

  expect(errors.phone).toMatch(/phone/i);
  expect(errors.captcha).toMatch(/captcha/i);
  expect(errors.otp).toMatch(/sms/i);
  expect(errors.password).toMatch(/8 characters/i);
  expect(errors.passwordConfirm).toMatch(/confirm/i);
  expect(hasResetPasswordErrors(errors)).toBe(true);
});

test('accepts a complete reset payload', () => {
  const errors = validateResetPasswordCredentials({
    phone: '09123334444',
    password: 'secret123',
    passwordConfirm: 'secret123',
    otp: '123456',
    captchaInput: 'ABCD',
  });

  expect(hasResetPasswordErrors(errors)).toBe(false);
});

test('send-otp gate requires phone and captcha', () => {
  expect(validateResetSendOtp('', '')).toEqual({
    phone: 'Enter your phone number.',
    captcha: 'Enter the captcha code.',
  });
});

test('formats otp expiry mm:ss', () => {
  expect(formatOtpExpiry(299)).toBe('04:59');
  expect(formatOtpExpiry(0)).toBe('00:00');
});
