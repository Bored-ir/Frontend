import { expect, test } from 'vitest';

import { localizeAuthMessage } from './localize-auth-message';
import { SIGNUP_PASSWORD_RULE_MESSAGE } from './validate-signup';

test('returns English messages unchanged', () => {
  expect(localizeAuthMessage('Invalid phone number or password.', 'en')).toBe(
    'Invalid phone number or password.',
  );
});

test('maps known auth API failures to Persian', () => {
  expect(localizeAuthMessage('Invalid phone number or password.', 'fa')).toBe(
    'شماره موبایل یا رمز عبور نادرست است.',
  );
  expect(localizeAuthMessage(SIGNUP_PASSWORD_RULE_MESSAGE, 'fa')).toMatch(/رمز عبور/);
});

test('leaves unknown server text unchanged', () => {
  expect(localizeAuthMessage('Rate limit exceeded', 'fa')).toBe('Rate limit exceeded');
});
