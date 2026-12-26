import { z } from 'zod/mini';
import { getApiBaseUrl } from '../config/env';
import { reportFailure } from '../monitoring/report';
import {
  clearSession,
  completeSessionRestore,
  getAccessToken,
  getSession,
  updateAccessToken,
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
  response?: 'csv' | 'download';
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
async function readCsv(response: Response) {
  if (response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'text/csv')
    throw new ApiError(
      'The server returned an invalid CSV response.',
      response.status,
      'invalid-response',
    );
  return new Blob([await response.arrayBuffer()], { type: 'text/csv;charset=utf-8' });
}
async function readDownload(response: Response) {
  const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType === 'application/json' || contentType?.endsWith('+json'))
    throw new ApiError(
      'The server returned an invalid file response.',
      response.status,
      'invalid-response',
    );
  return {
    blob: new Blob([await response.arrayBuffer()], {
      type: contentType ?? 'application/octet-stream',
    }),
    contentDisposition: response.headers.get('content-disposition'),
  };
}

// Order responses that can write the same browser cookie, including rotation and revocation.
let pendingCookieRequest: Promise<unknown> | undefined;
export async function runCookieRequest<T>(run: () => Promise<T>): Promise<T> {
  const request = pendingCookieRequest ? pendingCookieRequest.then(run, run) : run();
  pendingCookieRequest = request;
  try {
    return await request;
  } finally {
    if (pendingCookieRequest === request) pendingCookieRequest = undefined;
  }
}

const refreshSchema = z.object({ access: z.string().check(z.minLength(1)) });
let refreshing: { revision: number; promise: Promise<void> } | null = null;
function refreshAccess(revision: number): Promise<void> {
  if (refreshing?.revision === revision) return refreshing.promise;
  const restoring = getSession().status === 'restoring';
  const promise = runCookieRequest(async () => {
    try {
      if (getSession().revision !== revision)
        throw new DOMException('Session changed', 'AbortError');
      const response = await apiRequest('/api/accounts/refresh/', { method: 'POST' });
      const result = refreshSchema.safeParse(response);
      if (!result.success)
        throw new ApiError(
          'The session response does not match the API contract.',
          502,
          'invalid-response',
        );
      if (restoring) completeSessionRestore(result.data.access, revision);
      else if (!updateAccessToken(result.data.access, revision))
        throw new DOMException('Session changed', 'AbortError');
    } catch (error) {
      if (restoring) completeSessionRestore(null, revision);
      else if (
        getSession().revision === revision &&
        error instanceof ApiHttpError &&
        error.status === 401
      ) {
        clearSession('expired');
      }
      throw error;
    }
  }).finally(() => {
    if (refreshing?.promise === promise) refreshing = null;
  });
  refreshing = { revision, promise };
  return promise;
}

export async function restoreSession(): Promise<void> {
  const { status, revision } = getSession();
  if (status !== 'restoring') return;
  try {
    await refreshAccess(revision);
  } catch (error) {
    reportFailure(error, 'session', 'auth.session-restore');
    // The session has already settled; protected routes will send the user to login.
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
  headers.set(
    'Accept',
    options.response === 'csv'
      ? 'text/csv, application/json'
      : options.response === 'download'
        ? '*/*, application/json'
        : 'application/json',
  );
  headers.delete('Authorization');
  const formDataBody =
    typeof FormData !== 'undefined' && options.body instanceof FormData ? options.body : null;
  // Let the browser set multipart boundaries; JSON still needs an explicit content type.
  if (options.body !== undefined && !formDataBody) headers.set('Content-Type', 'application/json');
  if (formDataBody) headers.delete('Content-Type');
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
      ...(options.body !== undefined ? { body: formDataBody ?? JSON.stringify(options.body) } : {}),
    });
  }
  try {
    if (protectedRequest && getSession().status === 'restoring') await restoreSession();
    let response = await send();
    checkCancellation();
    if (protectedRequest && response.status === 401) {
      // Another request may already have refreshed the token while this one was in flight.
      if (headers.get('Authorization') === `Bearer ${getAccessToken()}`)
        await refreshAccess(revision);
      checkCancellation();
      response = await send();
    }
    const data =
      response.ok && options.response === 'csv'
        ? await readCsv(response)
        : response.ok && options.response === 'download'
          ? await readDownload(response)
          : await readBody(response);
    checkCancellation();
    if (
      protectedRequest &&
      response.status === 401 &&
      headers.get('Authorization') === `Bearer ${getAccessToken()}`
    ) {
      clearSession('expired');
    }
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
