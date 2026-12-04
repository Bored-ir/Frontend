import { expect, test } from 'vitest';

import { toCaptchaImageUrl } from './auth-api';

test('rewrites absolute captcha image URLs to same-origin proxy paths', () => {
  expect(
    toCaptchaImageUrl(
      'http://api.karboard.fpna.ir/captcha/image/9fd9d1173d1e74c158c46a3408cc1e0c9a6d7e56/',
    ),
  ).toBe('/captcha/image/9fd9d1173d1e74c158c46a3408cc1e0c9a6d7e56/');

  expect(toCaptchaImageUrl('https://api.karboard.fpna.ir/captcha/image/abc123/')).toBe(
    '/captcha/image/abc123/',
  );
});

test('upgrades plain http fallbacks that are not captcha paths', () => {
  expect(toCaptchaImageUrl('http://cdn.example.com/challenge.png')).toBe(
    'https://cdn.example.com/challenge.png',
  );
});
