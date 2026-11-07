import { normalizePhoneDigits } from '../lib/validate-login';
import type { AuthApi, AuthUser } from '../types/auth';

/**
 * Test/dev fixture only. Production UI uses `authApi` (POST /api/accounts/login/).
 */
export const MOCK_LOGIN_PHONE = '09120000000';
export const MOCK_LOGIN_PASSWORD = 'karboard';

const MOCK_USER: AuthUser = {
  id: 'user-mock-1',
  displayName: 'KarBoard Member',
  phone: MOCK_LOGIN_PHONE,
};

const NETWORK_DELAY_MS = 900;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export type { AuthApi };

export const mockAuthApi: AuthApi = {
  async login(credentials) {
    await wait(NETWORK_DELAY_MS);

    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const expected = normalizePhoneDigits(MOCK_LOGIN_PHONE).replace(/^\+/, '');

    if (phone === expected && credentials.password === MOCK_LOGIN_PASSWORD) {
      return { ok: true, user: MOCK_USER };
    }

    return {
      ok: false,
      code: 'invalid_credentials',
      message: 'Phone number or password is incorrect. Try the demo credentials.',
    };
  },
};
