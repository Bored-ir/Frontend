import { ApiHttpError, apiRequest } from '../../../shared/api/http';
import { normalizePhoneDigits } from '../lib/validate-login';
import type { AuthApi, AuthUser, LoginCredentials, LoginResult } from '../types/auth';

/**
 * KarBoard Auth — POST /api/accounts/login/ (accounts_login_create).
 * Request/response follow the published OpenAPI contract; do not invent fields.
 * @see https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create
 */
export type LoginRequestDto = {
  phone: string;
  password: string;
};

/** Documented Login schema only requires phone; extra token fields are tolerated if present. */
export type LoginResponseDto = {
  phone: string;
  access?: string;
  refresh?: string;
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

function toUser(dto: LoginResponseDto, fallbackPhone: string): AuthUser {
  const phone = dto.phone || fallbackPhone;
  return {
    id: phone,
    displayName: phone,
    phone,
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

      // Tokens are not in the documented Login schema; keep any that appear in memory only.
      memoryAccessToken = typeof dto.access === 'string' ? dto.access : null;
      memoryRefreshToken = typeof dto.refresh === 'string' ? dto.refresh : null;

      return { ok: true, user: toUser(dto, phone) };
    } catch (error) {
      if (error instanceof ApiHttpError) {
        if (error.status === 0) {
          return {
            ok: false,
            code: 'network',
            message: 'Could not reach the server. Check your connection and try again.',
          };
        }
        if (error.status === 400 || error.status === 401) {
          return {
            ok: false,
            code: 'invalid_credentials',
            message: error.message || 'Invalid phone number or password.',
          };
        }
        return {
          ok: false,
          code: 'network',
          message: 'Something went wrong. Please try again.',
        };
      }
      return {
        ok: false,
        code: 'network',
        message: 'Something went wrong. Please try again.',
      };
    }
  },
};
