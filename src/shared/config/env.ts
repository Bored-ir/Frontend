/** Public API origin only. Empty means same-origin (Vite proxies /api and /captcha in dev). */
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
      'VITE_API_BASE_URL must be an HTTP(S) origin without credentials, path or query.',
    );
  }
  return url.origin;
}
export const env = { apiBaseUrl: resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL) };
