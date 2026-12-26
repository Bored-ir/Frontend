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

export type MonitoringConfig = {
  dsn: string;
  environment: 'production' | 'staging';
  release: string;
};

export function resolveMonitoring(
  build: Pick<ImportMetaEnv, 'PROD' | 'MODE'> & Record<string, unknown>,
  origin: string,
): MonitoringConfig | undefined {
  if (!build.PROD || build.DEV || build.MODE === 'test' || build.MODE === 'development') return;
  if (!origin.startsWith('https://') || origin !== build.VITE_SENTRY_ORIGIN) return;
  const {
    VITE_SENTRY_DSN: dsn,
    VITE_SENTRY_ENVIRONMENT: environment,
    VITE_SENTRY_RELEASE: release,
  } = build;
  if (environment !== 'production' && environment !== 'staging') return;
  if (typeof release !== 'string' || !/^[a-f0-9]{40}$/.test(release)) return;
  if (typeof dsn !== 'string' || !/^https:\/\/[a-f0-9]{32}@[a-z0-9.-]+\/[1-9]\d*$/.test(dsn))
    return;
  try {
    const url = new URL(dsn);
    if (
      url.href !== dsn ||
      !url.hostname
        .split('.')
        .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    )
      return;
  } catch {
    return;
  }
  return { dsn, environment, release };
}

export function monitoringConfig() {
  return resolveMonitoring(
    {
      PROD: import.meta.env.PROD,
      DEV: import.meta.env.DEV,
      MODE: import.meta.env.MODE,
      VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
      VITE_SENTRY_ENVIRONMENT: import.meta.env.VITE_SENTRY_ENVIRONMENT,
      VITE_SENTRY_RELEASE: import.meta.env.VITE_SENTRY_RELEASE,
      VITE_SENTRY_ORIGIN: import.meta.env.VITE_SENTRY_ORIGIN,
    },
    window.location.origin,
  );
}
