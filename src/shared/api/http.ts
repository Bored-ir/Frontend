import { z } from 'zod';
import { getApiBaseUrl } from '../config/env';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  getSession,
  updateSessionTokens,
} from './session';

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
  headers?: HeadersInit;
  timeoutMs?: number;
  query?: Record<string, string | number | boolean | null | undefined>;
  auth?: 'protected' | 'public';
  responseType?: 'json' | 'blob';
};
export class ApiError extends ApiHttpError {
  constructor(
    message: string,
    status = 0,
    public readonly kind: 'http' | 'network' | 'timeout' | 'invalid-response' = 'http',
    public readonly details: unknown = undefined,
  ) {
    super(status, message, errorBody(details));
    this.name = 'ApiError';
  }
}
export type ApiRequestOptions = HttpRequestOptions;

export function messageFromApiBody(body: ApiErrorBody | null, fallback: string): string {
  if (!body) return fallback;
  if (typeof body.detail === 'string' && body.detail.trim()) return body.detail;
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
function isFormDataBody(value: unknown): value is FormData {
  return typeof FormData !== 'undefined' && value instanceof FormData;
}
async function readBody(response: Response): Promise<unknown> {
  const raw = await response.text();
  if (!raw.trim()) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    if (response.ok)
      throw new ApiError('The server returned invalid JSON.', response.status, 'invalid-response');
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
    if (!refresh) throw new ApiError('Your session has expired. Please log in again.', 401);
    const response = await fetch(`${getApiBaseUrl()}/api/accounts/refresh/`, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      credentials: 'include',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!response.ok) throw new ApiError('Unable to refresh your session.', response.status);
    const result = refreshSchema.safeParse(await readBody(response));
    if (!result.success)
      throw new ApiError(
        'The session response does not match the API contract.',
        502,
        'invalid-response',
      );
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
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const url = `${getApiBaseUrl()}${path}${params.size ? `${path.includes('?') ? '&' : '?'}${params}` : ''}`;
  const revision = getSession().revision;
  const protectedRequest = options.auth === 'protected';
  const headers = new Headers(options.headers);
  const isFormData = isFormDataBody(options.body);
  const formDataBody = isFormDataBody(options.body) ? options.body : undefined;
  const requestBody =
    options.body === undefined
      ? undefined
      : formDataBody !== undefined
        ? formDataBody
        : JSON.stringify(options.body);
  headers.set('Accept', options.responseType === 'blob' ? '*/*' : 'application/json');
  headers.delete('Authorization');
  if (isFormData) headers.delete('Content-Type');
  else if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const controller = new AbortController();
  const abort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', abort, { once: true });
  if (options.signal?.aborted) abort();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? 15000);
  const checkCancellation = () => {
    controller.signal.throwIfAborted();
    if (protectedRequest && getSession().revision !== revision)
      throw new DOMException('Session changed', 'AbortError');
  };
  async function send() {
    checkCancellation();
    if (protectedRequest) {
      const token = getAccessToken();
      if (!token) throw new ApiError('Please log in to continue.', 401);
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(url, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers,
      signal: controller.signal,
      ...(requestBody !== undefined ? { body: requestBody } : {}),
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
    if (response.ok && options.responseType === 'blob') {
      const blob = await response.blob();
      checkCancellation();
      return blob as T;
    }

    const data = await readBody(response);
    if (response.status !== 401) checkCancellation();
    if (!response.ok) {
      const body = errorBody(data);
      throw new ApiError(
        messageFromApiBody(body, `Request failed (${response.status}).`),
        response.status,
        'http',
        body,
      );
    }
    // Feature adapters validate this untrusted value with Zod before consuming it.
    return data as T;
  } catch (error) {
    if (options.signal?.aborted)
      throw options.signal.reason ?? new DOMException('Aborted', 'AbortError');
    if (timedOut) throw new ApiError('The request timed out. Please try again.', 0, 'timeout');
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    if (error instanceof Error && error.name === 'AbortError') throw error;
    if (error instanceof ApiHttpError) throw error;
    throw new ApiError('Network error. Check your connection and try again.', 0, 'network');
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
  }
}
