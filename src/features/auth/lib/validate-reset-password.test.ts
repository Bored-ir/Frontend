import { expect, test } from 'vitest';

import {
  formatOtpExpiry,
  hasResetPasswordErrors,
  validateResetPasswordCredentials,
  validateResetSendOtp,
} from './validate-reset-password';

test('requires phone, captcha, otp, and a password that meets signup rules', () => {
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
  expect(errors.password).toMatch(/uppercase, lowercase, number, and special/i);
  expect(errors.passwordConfirm).toMatch(/confirm/i);
  expect(hasResetPasswordErrors(errors)).toBe(true);
});

test('accepts a complete reset payload', () => {
  const errors = validateResetPasswordCredentials({
    phone: '09123334444',
    password: 'Secret12!',
    passwordConfirm: 'Secret12!',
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

test('returns Persian validation messages when language is fa', () => {
  const errors = validateResetPasswordCredentials(
    {
      phone: '',
      password: '',
      passwordConfirm: '',
      otp: '',
      captchaInput: '',
    },
    'fa',
  );

  expect(errors.phone).toBe('شماره موبایل خود را وارد کنید.');
  expect(errors.captcha).toBe('کد تصویر را وارد کنید.');
  expect(errors.otp).toBe('کد ۶ رقمی پیامک را وارد کنید.');
  expect(errors.password).toBe('رمز عبور جدید را وارد کنید.');
  expect(errors.passwordConfirm).toBe('رمز عبور جدید را تکرار کنید.');
});

test('formats otp expiry mm:ss', () => {
  expect(formatOtpExpiry(299)).toBe('04:59');
  expect(formatOtpExpiry(0)).toBe('00:00');
});
