import { ApiHttpError, apiRequest } from '../../../shared/api/http';
import { normalizeOtpDigits } from '../lib/validate-signup';
import { normalizePhoneDigits } from '../lib/validate-login';
import type {
  AuthApi,
  AuthUser,
  CaptchaChallenge,
  FetchCaptchaResult,
  LoginCredentials,
  LoginResult,
  RegisterCredentials,
  RegisterResult,
  SendOtpCredentials,
  SendOtpResult,
} from '../types/auth';

/**
 * KarBoard Auth adapters — follow the live OpenAPI contract.
 * @see https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_captcha_retrieve
 * @see https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create
 * @see https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_register_create
 * @see https://api.karboard.fpna.ir/api/docs/#/accounts/accounts_send_otp_create
 */
export type LoginRequestDto = {
  phone: string;
  password: string;
};

export type LoginResponseDto = {
  phone: string;
  access?: string;
  refresh?: string;
};

/** Observed live GET /api/accounts/captcha/ body (schema response body is incomplete). */
export type CaptchaResponseDto = {
  captcha_key: string;
  captcha_image: string;
};

export type SendOtpRequestDto = {
  phone: string;
  captcha_key: string;
  captcha_value: string;
};

export type SendOtpResponseDto = {
  phone: string;
};

export type RegisterRequestDto = {
  phone: string;
  otp: string;
  password: string;
  confirm_password: string;
};

export type RegisterResponseDto = {
  id: number;
  phone_number: string;
  created_at: string;
};

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

export function getAccessToken(): string | null {
  return memoryAccessToken;
}

export function getRefreshToken(): string | null {
  return memoryRefreshToken;
}

export function clearAuthTokens(): void {
  memoryAccessToken = null;
  memoryRefreshToken = null;
}

/**
 * Prefer same-origin `/captcha/...` so the Vite proxy can serve the image in local
 * development (API returns absolute `http://…/captcha/image/<key>/` URLs).
 */
export function toCaptchaImageUrl(imageUrl: string): string {
  const trimmed = imageUrl.trim();
  try {
    const parsed = new URL(
      trimmed,
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost',
    );
    if (parsed.pathname.startsWith('/captcha/')) {
      // Drop host so mixed-content http:// API hosts never load in https pages;
      // Vite proxies `/captcha` to the API in local development.
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Fall through to https upgrade.
  }
  return trimmed.replace(/^http:\/\//i, 'https://');
}

function toLoginUser(dto: LoginResponseDto, fallbackPhone: string): AuthUser {
  const phone = dto.phone || fallbackPhone;
  return {
    id: phone,
    displayName: phone,
    phone,
  };
}

function toRegisterUser(dto: RegisterResponseDto): AuthUser {
  return {
    id: String(dto.id),
    displayName: dto.phone_number,
    phone: dto.phone_number,
  };
}

function toChallenge(dto: CaptchaResponseDto): CaptchaChallenge {
  return {
    captchaKey: dto.captcha_key,
    captchaImageUrl: toCaptchaImageUrl(dto.captcha_image),
  };
}

function failureMessage(error: ApiHttpError, fallback: string): string {
  return error.message || fallback;
}

function mapHttpFailure(
  error: unknown,
  invalidFallback: string,
): { code: 'invalid_input' | 'network'; message: string } | null {
  if (!(error instanceof ApiHttpError)) return null;
  if (error.status === 0) {
    return {
      code: 'network',
      message: 'Could not reach the server. Check your connection and try again.',
    };
  }
  if (error.status === 400 || error.status === 401 || error.status === 409) {
    return {
      code: 'invalid_input',
      message: failureMessage(error, invalidFallback),
    };
  }
  return {
    code: 'network',
    message: 'Something went wrong. Please try again.',
  };
}

export const authApi: AuthApi = {
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const body: LoginRequestDto = {
      phone,
      password: credentials.password,
    };

    try {
      const dto = await apiRequest<LoginResponseDto>('/api/accounts/login/', {
        method: 'POST',
        body,
      });

      memoryAccessToken = typeof dto.access === 'string' ? dto.access : null;
      memoryRefreshToken = typeof dto.refresh === 'string' ? dto.refresh : null;

      return { ok: true, user: toLoginUser(dto, phone) };
    } catch (error) {
      const mapped = mapHttpFailure(error, 'Invalid phone number or password.');
      if (mapped) {
        return {
          ok: false,
          code: mapped.code === 'invalid_input' ? 'invalid_credentials' : 'network',
          message: mapped.message,
        };
      }
      return {
        ok: false,
        code: 'network',
        message: 'Something went wrong. Please try again.',
      };
    }
  },

  async fetchCaptcha(): Promise<FetchCaptchaResult> {
    const captchaUnavailable = 'Could not load captcha. Please try again.';
    try {
      const dto = await apiRequest<CaptchaResponseDto>('/api/accounts/captcha/', {
        method: 'GET',
      });
      if (!dto?.captcha_key || !dto?.captcha_image) {
        return {
          ok: false,
          code: 'network',
          message: captchaUnavailable,
        };
      }
      return { ok: true, challenge: toChallenge(dto) };
    } catch (error) {
      if (error instanceof ApiHttpError && error.status === 0) {
        return {
          ok: false,
          code: 'network',
          message: 'Could not reach the server. Check your connection and try again.',
        };
      }
      return {
        ok: false,
        code: 'network',
        message: captchaUnavailable,
      };
    }
  },

  async sendOtp(credentials: SendOtpCredentials): Promise<SendOtpResult> {
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const body: SendOtpRequestDto = {
      phone,
      captcha_key: credentials.captchaKey,
      // django-simple-captcha compares the raw typed value (ignore spaces users may add).
      captcha_value: credentials.captchaValue.replace(/\s+/g, ''),
    };

    try {
      const dto = await apiRequest<SendOtpResponseDto>('/api/accounts/send-otp/', {
        method: 'POST',
        body,
      });
      return { ok: true, phone: dto.phone || phone };
    } catch (error) {
      const mapped = mapHttpFailure(error, 'Could not send the SMS code. Try again.');
      if (mapped) return { ok: false, ...mapped };
      return {
        ok: false,
        code: 'network',
        message: 'Something went wrong. Please try again.',
      };
    }
  },

  async register(credentials: RegisterCredentials): Promise<RegisterResult> {
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const body: RegisterRequestDto = {
      phone,
      otp: normalizeOtpDigits(credentials.otp),
      password: credentials.password,
      confirm_password: credentials.confirmPassword,
    };

    try {
      const dto = await apiRequest<RegisterResponseDto>('/api/accounts/register/', {
        method: 'POST',
        body,
      });
      return { ok: true, user: toRegisterUser(dto) };
    } catch (error) {
      if (error instanceof ApiHttpError && error.body) {
        const field = firstFieldError(error.body, [
          'password',
          'confirm_password',
          'otp',
          'phone',
        ] as const);
        if (field) {
          return {
            ok: false,
            code: 'invalid_input',
            message: field.message,
            field:
              field.name === 'confirm_password'
                ? 'confirmPassword'
                : (field.name as 'password' | 'otp' | 'phone'),
          };
        }
      }
      const mapped = mapHttpFailure(
        error,
        'Could not create your account. Check the details and try again.',
      );
      if (mapped) return { ok: false, ...mapped };
      return {
        ok: false,
        code: 'network',
        message: 'Something went wrong. Please try again.',
      };
    }
  },
};

function firstFieldError(
  body: Record<string, unknown>,
  fields: readonly string[],
): { name: string; message: string } | null {
  for (const name of fields) {
    const value = body[name];
    if (typeof value === 'string' && value.trim()) return { name, message: value };
    if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
      return { name, message: value[0] };
    }
  }
  return null;
}
