import { z } from 'zod/mini';
import {
  beginSignOut,
  clearSession,
  completeSignOut,
  establishSession,
  getSession,
} from '../../../shared/api/session';
import { ApiError, ApiHttpError, apiRequest, runCookieRequest } from '../../../shared/api/http';
import { reportFailure } from '../../../shared/monitoring/report';
import { captchaRequestBody } from '../lib/captcha';
import { normalizeOtpDigits } from '../lib/validate-signup';
import { normalizePhoneDigits } from '../lib/validate-login';
import type {
  AuthApi,
  AuthUser,
  CaptchaChallenge,
  FetchCaptchaResult,
  ForgotPasswordCredentials,
  ForgotPasswordResult,
  LoginCredentials,
  LoginResult,
  RegisterCredentials,
  RegisterResult,
  ResetPasswordCredentials,
  ResetPasswordResult,
  SendOtpCredentials,
  SendOtpResult,
  VerifyPasswordOtpCredentials,
  VerifyPasswordOtpResult,
} from '../types/auth';

/**
 * KarBoard Auth adapters — follow the live OpenAPI contract.
 * @see https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_captcha_retrieve
 * @see https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_login_create
 * @see https://api.karboard.fpna.ir/api/docs/#/Auth/accounts_register_create
 * @see https://api.karboard.fpna.ir/api/docs/#/accounts/accounts_send_otp_create
 * @see https://api.karboard.fpna.ir/api/docs/#/accounts/accounts_password_forgot_create
 * @see https://api.karboard.fpna.ir/api/docs/#/accounts/accounts_password_verify_otp_create
 * @see https://api.karboard.fpna.ir/api/docs/#/accounts/accounts_password_reset_create
 */
export type LoginRequestDto = {
  phone: string;
  password: string;
};

const loginResponseSchema = z.object({
  message: z.string(),
  access: z.string().check(z.minLength(1)),
});
export type LoginResponseDto = z.infer<typeof loginResponseSchema>;

const turnstileCaptchaSchema = z.object({
  provider: z.literal('turnstile'),
  site_key: z.string().check(z.minLength(1)),
});

const localCaptchaSchema = z.object({
  provider: z.literal('local'),
  captcha_key: z.string().check(z.minLength(1)),
  captcha_image: z.string().check(z.minLength(1)),
});

const captchaResponseSchema = z.discriminatedUnion('provider', [
  turnstileCaptchaSchema,
  localCaptchaSchema,
]);

/** Live GET /api/accounts/captcha/ body. Provider selects Turnstile or the local image fallback. */
export type CaptchaResponseDto = z.infer<typeof captchaResponseSchema>;

export type TurnstileCaptchaRequestDto = {
  captcha_token: string;
};

export type LocalCaptchaRequestDto = {
  captcha_key: string;
  captcha_value: string;
};

export type SendOtpRequestDto = {
  phone: string;
} & (TurnstileCaptchaRequestDto | LocalCaptchaRequestDto);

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

export type ForgotPasswordRequestDto = {
  phone: string;
} & (TurnstileCaptchaRequestDto | LocalCaptchaRequestDto);

export type ForgotPasswordResponseDto = {
  phone: string;
};

export type VerifyPasswordOtpRequestDto = {
  phone: string;
  otp: string;
};

export type VerifyPasswordOtpResponseDto = {
  phone: string;
  otp: string;
};

export type ResetPasswordRequestDto = {
  phone: string;
  password: string;
  password_confirm: string;
};

export type ResetPasswordResponseDto = {
  phone: string;
};

export async function logout() {
  const revision = beginSignOut();
  try {
    await runCookieRequest(() => apiRequest('/api/accounts/logout/', { method: 'POST' }));
  } finally {
    completeSignOut(revision);
  }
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

function toLoginUser(phone: string): AuthUser {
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

export function parseCaptchaChallenge(value: unknown): CaptchaChallenge | null {
  const parsed = captchaResponseSchema.safeParse(value);
  if (!parsed.success) return null;
  if (parsed.data.provider === 'turnstile') {
    return { provider: 'turnstile', siteKey: parsed.data.site_key };
  }
  return {
    provider: 'local',
    captchaKey: parsed.data.captcha_key,
    captchaImageUrl: toCaptchaImageUrl(parsed.data.captcha_image),
  };
}

function isLocalCaptchaFallback(error: ApiHttpError): boolean {
  return error.status === 503 && error.body?.fallback_provider === 'local';
}

function mapCaptchaHttpFailure(
  error: unknown,
  invalidFallback: string,
): {
  code: 'invalid_input' | 'network' | 'captcha_fallback';
  message: string;
} | null {
  if (!(error instanceof ApiHttpError)) return null;
  if (isLocalCaptchaFallback(error)) {
    return {
      code: 'captcha_fallback',
      message: failureMessage(
        error,
        'The CAPTCHA service is temporarily unavailable. Please try again.',
      ),
    };
  }
  return mapHttpFailure(error, invalidFallback);
}

function failureMessage(error: ApiHttpError, fallback: string): string {
  return error.message || fallback;
}

function mapHttpFailure(
  error: unknown,
  invalidFallback: string,
  operation?: 'auth.login',
): { code: 'invalid_input' | 'network'; message: string } | null {
  reportFailure(error, 'auth', operation);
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
      return await runCookieRequest(async () => {
        const revision = getSession().revision;
        const response = await apiRequest('/api/accounts/login/', { method: 'POST', body });
        if (getSession().revision !== revision)
          throw new DOMException('Session changed', 'AbortError');

        const parsed = loginResponseSchema.safeParse(response);
        if (!parsed.success) {
          reportFailure(
            new ApiError('Invalid login response', 502, 'invalid-response'),
            'auth',
            'auth.login',
          );
          clearSession();
          return {
            ok: false,
            code: 'network',
            message: 'The login response does not match the API contract.',
          };
        }
        establishSession(parsed.data.access);
        return { ok: true, user: toLoginUser(phone) };
      });
    } catch (error) {
      const mapped = mapHttpFailure(error, 'Invalid phone number or password.', 'auth.login');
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
    const requestChallenge = async (attempt: 1 | 2): Promise<FetchCaptchaResult> => {
      try {
        const dto = await apiRequest<unknown>('/api/accounts/captcha/', {
          method: 'GET',
        });
        const challenge = parseCaptchaChallenge(dto);
        if (!challenge) {
          if (attempt === 2)
            reportFailure(
              new ApiError('Invalid captcha response', 502, 'invalid-response'),
              'auth',
              'auth.captcha',
            );
          return {
            ok: false,
            code: 'network',
            message: captchaUnavailable,
          };
        }
        return { ok: true, challenge };
      } catch (error) {
        if (attempt === 2) reportFailure(error, 'auth', 'auth.captcha');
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
    };

    const first = await requestChallenge(1);
    // The local Vite proxy occasionally drops the captcha GET with a socket hang up.
    if (first.ok) return first;
    return requestChallenge(2);
  },

  async sendOtp(credentials: SendOtpCredentials): Promise<SendOtpResult> {
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const body: SendOtpRequestDto = {
      phone,
      ...captchaRequestBody(credentials),
    };

    try {
      const dto = await apiRequest<SendOtpResponseDto>('/api/accounts/send-otp/', {
        method: 'POST',
        body,
      });
      return { ok: true, phone: dto.phone || phone };
    } catch (error) {
      const mapped = mapCaptchaHttpFailure(error, 'Could not send the SMS code. Try again.');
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

  async forgotPassword(credentials: ForgotPasswordCredentials): Promise<ForgotPasswordResult> {
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const body: ForgotPasswordRequestDto = {
      phone,
      ...captchaRequestBody(credentials),
    };

    try {
      const dto = await apiRequest<ForgotPasswordResponseDto>('/api/accounts/password/forgot/', {
        method: 'POST',
        body,
      });
      return { ok: true, phone: dto.phone || phone };
    } catch (error) {
      const mapped = mapCaptchaHttpFailure(error, 'Could not send the reset SMS. Try again.');
      if (mapped) return { ok: false, ...mapped };
      return {
        ok: false,
        code: 'network',
        message: 'Something went wrong. Please try again.',
      };
    }
  },

  async verifyPasswordOtp(
    credentials: VerifyPasswordOtpCredentials,
  ): Promise<VerifyPasswordOtpResult> {
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const otp = normalizeOtpDigits(credentials.otp);
    const body: VerifyPasswordOtpRequestDto = { phone, otp };

    try {
      const dto = await apiRequest<VerifyPasswordOtpResponseDto>(
        '/api/accounts/password/verify-otp/',
        {
          method: 'POST',
          body,
        },
      );
      return { ok: true, phone: dto.phone || phone, otp: dto.otp || otp };
    } catch (error) {
      const mapped = mapHttpFailure(error, 'Invalid or expired verification code.');
      if (mapped) return { ok: false, ...mapped };
      return {
        ok: false,
        code: 'network',
        message: 'Something went wrong. Please try again.',
      };
    }
  },

  async resetPassword(credentials: ResetPasswordCredentials): Promise<ResetPasswordResult> {
    const phone = normalizePhoneDigits(credentials.phone).replace(/^\+/, '');
    const body: ResetPasswordRequestDto = {
      phone,
      password: credentials.password,
      password_confirm: credentials.passwordConfirm,
    };

    try {
      const dto = await apiRequest<ResetPasswordResponseDto>('/api/accounts/password/reset/', {
        method: 'POST',
        body,
      });
      return { ok: true, phone: dto.phone || phone };
    } catch (error) {
      const mapped = mapHttpFailure(
        error,
        'Could not reset your password. Check the details and try again.',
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
