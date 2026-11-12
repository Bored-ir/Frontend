import { env } from '../config/env';
import { getAccessToken, getSessionSnapshot, requireAuthentication } from './session';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number = 0,
    public readonly kind: 'http' | 'network' | 'timeout' | 'invalid-response' = 'http',
    public readonly details: unknown = undefined,
  ) {
    super(message);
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
const messages: Record<number, string> = {
  400: 'Please check the submitted values.',
  401: 'Authentication required.',
  403: 'You do not have permission for this action.',
  404: 'The requested resource is unavailable.',
  409: 'The resource changed. Refresh before trying again.',
  429: 'Too many requests. Try again later.',
};

/** Native Fetch boundary. Public calls never consult the optional token provider. */
export async function apiRequest(path: string, options: ApiRequestOptions = {}): Promise<unknown> {
  if (!path.startsWith('/') || path.startsWith('//'))
    throw new Error('Use a same-origin API path.');
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const suffix = query.size ? `${path.includes('?') ? '&' : '?'}${query}` : '';
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const scope = getSessionSnapshot();
  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', abort, { once: true });
  if (options.signal?.aborted) abort();
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? 15000);
  try {
    if (options.auth === 'protected') {
      const token = await getAccessToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }
    controller.signal.throwIfAborted();
    const response = await fetch(`${env.apiBaseUrl}${path}${suffix}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers,
      signal: controller.signal,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
    // Do not let an obsolete account's 401 invalidate a newer session.
    if (response.status === 401 && options.auth === 'protected' && scope === getSessionSnapshot())
      requireAuthentication();
    const raw = response.status === 204 ? '' : await response.text();
    let data: unknown;
    try {
      data = raw.trim() ? JSON.parse(raw) : undefined;
    } catch {
      if (response.ok)
        throw new ApiError(
          'The server returned invalid JSON.',
          response.status,
          'invalid-response',
        );
    }
    if (!response.ok)
      throw new ApiError(
        messages[response.status] ?? 'The server could not complete the request.',
        response.status,
        'http',
        data,
      );
    return data;
  } catch (error) {
    if (options.signal?.aborted)
      throw options.signal.reason ?? new DOMException('Aborted', 'AbortError');
    if (timedOut) throw new ApiError('The request timed out. Please try again.', 0, 'timeout');
    if (error instanceof ApiError) throw error;
    throw new ApiError('Unable to reach the server. Please try again.', 0, 'network');
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
  }
}
