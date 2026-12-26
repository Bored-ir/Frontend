import { normalizePhoneDigits } from '../lib/validate-login';
import type { AuthApi, AuthUser, CaptchaProof } from '../types/auth';

/**
 * Test/dev fixture only. Production UI uses `authApi`.
 */
export const MOCK_LOGIN_PHONE = '09120000000';
export const MOCK_LOGIN_PASSWORD = 'karboard';
export const MOCK_OTP = '123456';
export const MOCK_CAPTCHA_KEY = 'mock-captcha-key';
export const MOCK_CAPTCHA_VALUE = 'ABCD';
export const MOCK_TURNSTILE_TOKEN = 'mock-turnstile-token';

const MOCK_USER: AuthUser = {
  id: 'user-mock-1',
  displayName: 'KarBoard Member',
  phone: MOCK_LOGIN_PHONE,
};

const NETWORK_DELAY_MS = 400;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function captchaAccepted(proof: CaptchaProof): boolean {
  if (proof.provider === 'turnstile') {
    return proof.captchaToken.trim() === MOCK_TURNSTILE_TOKEN;
  }
  return (
    proof.captchaKey === MOCK_CAPTCHA_KEY &&
    proof.captchaValue.trim().toUpperCase() === MOCK_CAPTCHA_VALUE
  );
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

  async fetchCaptcha() {
    await wait(NETWORK_DELAY_MS);
    return {
      ok: true,
      challenge: {
        provider: 'local',
        captchaKey: MOCK_CAPTCHA_KEY,
        captchaImageUrl:
          'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><text x="12" y="26" font-size="18">ABCD</text></svg>',
      },
    };
  },

  async sendOtp(credentials) {
    await wait(NETWORK_DELAY_MS);
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    if (phone.length < 10) {
      return { ok: false, code: 'invalid_input', message: 'Enter a valid phone number.' };
    }
    if (!captchaAccepted(credentials)) {
      return { ok: false, code: 'invalid_input', message: 'Invalid captcha.' };
    }
    return { ok: true, phone };
  },

  async register(credentials) {
    await wait(NETWORK_DELAY_MS);
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    if (credentials.otp.replace(/\D/g, '') !== MOCK_OTP) {
      return { ok: false, code: 'invalid_input', message: 'Invalid verification code.' };
    }
    if (credentials.password !== credentials.confirmPassword) {
      return { ok: false, code: 'invalid_input', message: 'Passwords do not match.' };
    }
    return {
      ok: true,
      user: { id: 'user-mock-new', displayName: phone, phone },
    };
  },

  async forgotPassword(credentials) {
    await wait(NETWORK_DELAY_MS);
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    if (phone.length < 10) {
      return { ok: false, code: 'invalid_input', message: 'Enter a valid phone number.' };
    }
    if (!captchaAccepted(credentials)) {
      return { ok: false, code: 'invalid_input', message: 'Invalid captcha.' };
    }
    return { ok: true, phone };
  },

  async verifyPasswordOtp(credentials) {
    await wait(NETWORK_DELAY_MS);
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const otp = credentials.otp.replace(/\D/g, '');
    if (otp !== MOCK_OTP) {
      return { ok: false, code: 'invalid_input', message: 'Invalid verification code.' };
    }
    return { ok: true, phone, otp };
  },

  async resetPassword(credentials) {
    await wait(NETWORK_DELAY_MS);
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    if (credentials.password.length < 8) {
      return {
        ok: false,
        code: 'invalid_input',
        message: 'Password must be at least 8 characters.',
      };
    }
    if (credentials.password !== credentials.passwordConfirm) {
      return { ok: false, code: 'invalid_input', message: 'Passwords do not match.' };
    }
    return { ok: true, phone };
  },
};
