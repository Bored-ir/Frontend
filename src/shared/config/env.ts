/**
 * Public frontend configuration only. Never place secrets in VITE_* values.
 * Empty base URL means same-origin `/api/...` (Vite proxy in local development).
 */
export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured !== 'string') return '';
  return configured.replace(/\/$/, '');
}
