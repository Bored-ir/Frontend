import { afterEach, expect, test } from 'vitest';
import {
  clearSession,
  establishSession,
  getSession,
  getAccessToken,
  updateSessionTokens,
} from './session';
afterEach(() => clearSession());
const token = (claims: unknown) => `synthetic.${btoa(JSON.stringify(claims))}.synthetic`;
test('numeric JWT identity scopes preferences, while missing or unreliable identity stays session-only', () => {
  establishSession({ access: token({ user_id: 42 }), refresh: 'synthetic' });
  expect(getSession().accountId).toBe('42');
  expect(getSession()).not.toHaveProperty('access');
  establishSession({ access: token({ sub: '57' }), refresh: 'synthetic' });
  expect(getSession().accountId).toBe('57');
  for (const claims of [{}, { user_id: -1 }, { user_id: 'display-name' }]) {
    establishSession({ access: token(claims), refresh: 'synthetic' });
    expect(getSession().accountId).toBeNull();
  }
});
test('token rotation retains cache scope, and old refresh completion cannot overwrite another login', () => {
  establishSession({ access: token({ user_id: 1 }), refresh: 'synthetic' });
  const original = getSession();
  expect(updateSessionTokens({ access: 'rotated' }, original.revision)).toBe(true);
  expect(getSession()).toBe(original);
  establishSession({ access: 'new-account-access', refresh: 'synthetic-new' });
  expect(updateSessionTokens({ access: 'late-old-token' }, original.revision)).toBe(false);
  expect(getAccessToken()).toBe('new-account-access');
});
