import { getApiBaseUrl } from '../config/env';
import { getAccessToken, getSessionSnapshot, requireAuthentication } from './session';

export type ApiErrorBody = {
  detail?: unknown;
  non_field_errors?: unknown;
  [key: string]: unknown;
};

export class ApiHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body: ApiErrorBody | null,
  ) {
    super(message);
    this.name = 'ApiHttpError';
  }
}

function asApiErrorBody(value: unknown): ApiErrorBody | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as ApiErrorBody;
}

export class ApiError extends ApiHttpError {
  constructor(
    message: string,
    status: number = 0,
    public readonly kind: 'http' | 'network' | 'timeout' | 'invalid-response' = 'http',
    public readonly details: unknown = undefined,
  ) {
    super(status, message, asApiErrorBody(details));
    this.name = 'ApiError';
  }
}

export type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  signal?: AbortSignal;
  auth?: 'public' | 'protected';
  timeoutMs?: number;
  headers?: HeadersInit;
};

export type HttpRequestOptions = ApiRequestOptions;

const messages: Record<number, string> = {
  400: 'Please check the submitted values.',
  401: 'Authentication required.',
  403: 'You do not have permission for this action.',
  404: 'The requested resource is unavailable.',
  409: 'The resource changed. Refresh before trying again.',
  429: 'Too many requests. Try again later.',
};

export function messageFromApiBody(body: ApiErrorBody | null, fallback: string): string {
  if (!body) return fallback;

  if (typeof body.detail === 'string' && body.detail.trim()) {
    return body.detail;
  }

  if (Array.isArray(body.non_field_errors)) {
    const [first] = body.non_field_errors;
    if (typeof first === 'string' && first.trim()) return first;
  }

  for (const value of Object.values(body)) {
    if (typeof value === 'string' && value.trim()) return value;
    if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
      return value[0];
    }
  }

  return fallback;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.includes('\\') ||
    path.includes('#') ||
    /[\t\r\n]/.test(path)
  ) {
    throw new Error('Use a root-relative API path.');
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }

  const suffix = query.size ? `${path.includes('?') ? '&' : '?'}${query}` : '';
  const headers = new Headers(options.headers);

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const isProtected = options.auth === 'protected';
  const sessionSnapshot = isProtected ? getSessionSnapshot() : undefined;
  const controller = new AbortController();
  const callerSignal = options.signal;
  const abort = () => controller.abort(callerSignal?.reason);

  callerSignal?.addEventListener('abort', abort, { once: true });
  if (callerSignal?.aborted) abort();

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? 15000);

  try {
    controller.signal.throwIfAborted();

    if (isProtected) {
      const token = await getAccessToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      controller.signal.throwIfAborted();
    }

    const response = await fetch(`${getApiBaseUrl()}${path}${suffix}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers,
      signal: controller.signal,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

    if (response.status === 401 && isProtected && sessionSnapshot === getSessionSnapshot()) {
      requireAuthentication();
    }

    const raw = response.status === 204 ? '' : await response.text();
    let data: unknown;

    if (raw.trim()) {
      try {
        data = JSON.parse(raw);
      } catch {
        if (response.ok) {
          throw new ApiError(
            'The server returned invalid JSON.',
            response.status,
            'invalid-response',
          );
        }
      }
    }

    if (!response.ok) {
      const fallback = messages[response.status] ?? 'The server could not complete the request.';
      throw new ApiError(
        messageFromApiBody(asApiErrorBody(data), fallback),
        response.status,
        'http',
        data,
      );
    }

    return data as T;
  } catch (error) {
    if (callerSignal?.aborted) {
      throw callerSignal.reason ?? new DOMException('Aborted', 'AbortError');
    }
    if (timedOut) {
      throw new ApiError('The request timed out. Please try again.', 0, 'timeout');
    }
    if (error instanceof ApiError) throw error;

    throw new ApiError('Unable to reach the server. Please try again.', 0, 'network');
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', abort);
  }
}