import { expect, test } from 'vitest';

import { buildCaptchaProof, captchaRequestBody, validateCaptchaReady } from './captcha';

test('requires a typed code for the local image challenge', () => {
  expect(
    validateCaptchaReady(
      { provider: 'local', captchaKey: 'key', captchaImageUrl: '/captcha/image/key/' },
      '',
      '',
    ),
  ).toMatch(/captcha/i);
  expect(
    validateCaptchaReady(
      { provider: 'local', captchaKey: 'key', captchaImageUrl: '/captcha/image/key/' },
      'ABCD',
      '',
    ),
  ).toBeUndefined();
});

test('requires a Turnstile token instead of typed captcha text', () => {
  expect(validateCaptchaReady({ provider: 'turnstile', siteKey: 'site-key' }, '', '')).toMatch(
    /captcha/i,
  );
  expect(
    validateCaptchaReady({ provider: 'turnstile', siteKey: 'site-key' }, '', 'widget-token'),
  ).toBeUndefined();
});

test('maps Turnstile and local proofs to the API body fields', () => {
  expect(
    captchaRequestBody(
      buildCaptchaProof({ provider: 'turnstile', siteKey: 'site-key' }, '', ' widget-token '),
    ),
  ).toEqual({ captcha_token: 'widget-token' });
  expect(
    captchaRequestBody(
      buildCaptchaProof(
        { provider: 'local', captchaKey: 'key', captchaImageUrl: '/captcha/image/key/' },
        'AB CD',
        '',
      ),
    ),
  ).toEqual({ captcha_key: 'key', captcha_value: 'ABCD' });
});
