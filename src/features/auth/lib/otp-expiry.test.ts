import { expect, test } from 'vitest';

import { formatOtpExpiry } from './otp-expiry';

test('formats otp expiry mm:ss', () => {
  expect(formatOtpExpiry(299)).toBe('04:59');
  expect(formatOtpExpiry(0)).toBe('00:00');
});
