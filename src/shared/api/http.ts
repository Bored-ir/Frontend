import { z } from 'zod';
import { getApiBaseUrl } from '../config/env';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  getSession,
  updateSessionTokens,
} from './session';
import { getAccessToken, getSessionSnapshot, requireAuthentication } from './session';

export type ApiErrorBody = { detail?: unknown; non_field_errors?: unknown; [key: string]: unknown };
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
export type HttpRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  query?: Record<string, string | number | undefined>;
  auth?: 'protected' | 'public';
};
export function messageFromApiBody(body: ApiErrorBody | null, fallback: string): string {
  if (!body) return fallback;
  if (typeof body.detail === 'string' && body.detail.trim()) return body.detail;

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
    if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) return value[0];
  }

  return fallback;
}
function errorBody(value: unknown): ApiErrorBody | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null;
}
async function readBody(response: Response): Promise<unknown> {
  const raw = await response.text();
  if (!raw.trim()) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    if (response.ok)
      throw new ApiHttpError(response.status, 'The server returned invalid JSON.', null);
    return null;
  }
}
const refreshSchema = z.object({
  access: z.string().min(1),
  refresh: z.string().min(1).optional(),
});
let refreshing: { revision: number; promise: Promise<void> } | null = null;
async function refreshAccess(revision: number): Promise<void> {
  if (refreshing?.revision === revision) return refreshing.promise;
  const refresh = getRefreshToken();
  const promise = (async () => {
    if (!refresh)
      throw new ApiHttpError(401, 'Your session has expired. Please log in again.', null);
    const response = await fetch(`${getApiBaseUrl()}/api/accounts/refresh/`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!response.ok)
      throw new ApiHttpError(response.status, 'Unable to refresh your session.', null);
    const result = refreshSchema.safeParse(await readBody(response));
    if (!result.success)
      throw new ApiHttpError(502, 'The session response does not match the API contract.', null);
    if (!updateSessionTokens(result.data, revision))
      throw new DOMException('Session changed', 'AbortError');
  })();
  refreshing = { revision, promise };
  try {
    await promise;
  } catch (error) {
    if (
      getSession().revision === revision &&
      error instanceof ApiHttpError &&
      [400, 401].includes(error.status)
    ) {
      clearSession('expired');
    }
    throw error;
  } finally {
    if (refreshing?.promise === promise) refreshing = null;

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
}

/** Only the configured API origin and root-relative /api paths may receive a bearer token. */
export async function apiRequest<T = unknown>(
  path: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  if (
    !path.startsWith('/api/') ||
    path.includes('\\') ||
    path.includes('#') ||
    /[\t\r\n]/.test(path) ||
    path.includes('..')
  ) {
    throw new Error('Use a root-relative /api/ path.');
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const url = `${getApiBaseUrl()}${path}${params.size ? `?${params}` : ''}`;
  const revision = getSession().revision;
  const protectedRequest = options.auth === 'protected';
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  headers.delete('Authorization');
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const checkCancellation = () => {
    options.signal?.throwIfAborted();
    if (protectedRequest && getSession().revision !== revision)
      throw new DOMException('Session changed', 'AbortError');
  };
  async function send() {
    checkCancellation();
    if (protectedRequest) {
      const token = getAccessToken();
      if (!token) throw new ApiHttpError(401, 'Please log in to continue.', null);
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(url, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers,
      ...(options.signal ? { signal: options.signal } : {}),
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  }
  try {
    let response = await send();
    checkCancellation();
    if (protectedRequest && response.status === 401) {
      // Another request may already have refreshed the token while this one was in flight.
      if (headers.get('Authorization') === `Bearer ${getAccessToken()}`)
        await refreshAccess(revision);
      checkCancellation();
      response = await send();
      if (response.status === 401 && getSession().revision === revision) clearSession('expired');
    }
    const data = await readBody(response);
    if (response.status !== 401) checkCancellation();
    if (!response.ok) {
      const body = errorBody(data);
      throw new ApiHttpError(
        response.status,
        messageFromApiBody(body, `Request failed (${response.status}).`),
        body,
      );
    }
    // Feature adapters validate this untrusted value with Zod before consuming it.
    return data as T;
  } catch (error) {
    if (options.signal?.aborted)
      throw options.signal.reason ?? new DOMException('Aborted', 'AbortError');
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    if (error instanceof Error && error.name === 'AbortError') throw error;
    if (error instanceof ApiHttpError) throw error;
    throw new ApiHttpError(0, 'Network error. Check your connection and try again.', null);
  }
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
