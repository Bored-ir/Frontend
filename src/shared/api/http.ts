import { getApiBaseUrl } from '../config/env';

export type ApiErrorBody = {
  detail?: unknown;
  non_field_errors?: unknown;
  [key: string]: unknown;
};

export class ApiHttpError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody | null;

  constructor(status: number, message: string, body: ApiErrorBody | null) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
    this.body = body;
  }
}

export type HttpRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

function joinUrl(path: string): string {
  const base = getApiBaseUrl();
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

async function readBody(response: Response): Promise<ApiErrorBody | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as ApiErrorBody;
  } catch {
    return { detail: text };
  }
}

export function messageFromApiBody(body: ApiErrorBody | null, fallback: string): string {
  if (!body) return fallback;
  if (typeof body.detail === 'string' && body.detail.trim()) return body.detail;
  if (Array.isArray(body.non_field_errors) && body.non_field_errors.length > 0) {
    const first = body.non_field_errors[0];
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

/** Minimal JSON fetch helper for feature adapters. */
export async function apiRequest<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const init: RequestInit = {
    method: options.method ?? 'GET',
    headers,
    credentials: 'include',
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }
  if (options.signal) {
    init.signal = options.signal;
  }

  let response: Response;
  try {
    response = await fetch(joinUrl(path), init);
  } catch {
    throw new ApiHttpError(0, 'Network error. Check your connection and try again.', null);
  }

  if (!response.ok) {
    const body = await readBody(response);
    throw new ApiHttpError(
      response.status,
      messageFromApiBody(body, `Request failed (${response.status}).`),
      body,
    );
  }

  if (response.status === 204) return undefined as T;
  const body = await readBody(response);
  return body as T;
}
