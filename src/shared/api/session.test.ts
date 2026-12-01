import { afterEach, expect, test } from 'vitest';
import {
  clearSession,
  establishSession,
  getSession,
  getAccessToken,
  updateAccessToken,
} from './session';
afterEach(() => clearSession());
const token = (claims: unknown) => `synthetic.${btoa(JSON.stringify(claims))}.synthetic`;
test('numeric JWT identity scopes preferences, while missing or unreliable identity stays session-only', () => {
  establishSession(token({ user_id: 42 }));
  expect(getSession().accountId).toBe('42');
  expect(getSession()).not.toHaveProperty('access');
  establishSession(token({ sub: '57' }));
  expect(getSession().accountId).toBe('57');
  for (const claims of [{}, { user_id: -1 }, { user_id: 'display-name' }]) {
    establishSession(token(claims));
    expect(getSession().accountId).toBeNull();
  }
});
test('token rotation retains cache scope, and old refresh completion cannot overwrite another login', () => {
  establishSession(token({ user_id: 1 }));
  const original = getSession();
  expect(updateAccessToken('rotated', original.revision)).toBe(true);
  expect(getSession()).toBe(original);
  establishSession('new-account-access');
  expect(updateAccessToken('late-old-token', original.revision)).toBe(false);
  expect(getAccessToken()).toBe('new-account-access');
});
