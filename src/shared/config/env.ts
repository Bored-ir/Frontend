/**
 * Public frontend configuration. Keep secrets out of VITE_* values.
 * An empty API origin uses the same-origin /api and /captcha paths.
 * Vite proxies those paths in local development.
 */
export function resolveApiBaseUrl(value: string | undefined): string {
  const base = (value ?? '').trim().replace(/\/+$/, '');
  if (!base) return '';

  const url = new URL(base);
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  ) {
    throw new Error(
      'VITE_API_BASE_URL must be an HTTP(S) origin without credentials, path, query, or fragment.',
    );
  }

  return url.origin;
}

export const env = {
  apiBaseUrl: resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
};

export function getApiBaseUrl(): string {
  return env.apiBaseUrl;
}
