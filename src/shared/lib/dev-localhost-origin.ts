/** Turnstile allows `localhost`; `127.0.0.1` is rejected as an unauthorized domain. */
export function localhostDevHref(href: string): string | null {
  const url = new URL(href);
  if (url.hostname !== '127.0.0.1') return null;
  url.hostname = 'localhost';
  return url.toString();
}

export function redirectLoopbackIpToLocalhost(): void {
  if (!import.meta.env.DEV) return;
  const next = localhostDevHref(window.location.href);
  if (next) window.location.replace(next);
}
