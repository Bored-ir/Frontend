const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

declare global {
  interface Window {
    turnstile?: unknown;
  }
}

export type TurnstileRenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: () => void;
  language?: string;
  theme?: 'light' | 'dark' | 'auto';
};

export type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

let loader: Promise<TurnstileApi> | null = null;

function readTurnstileApi(value: unknown): TurnstileApi | null {
  if (value === null || typeof value !== 'object') return null;
  const api = value as Record<string, unknown>;
  if (
    typeof api.render !== 'function' ||
    typeof api.reset !== 'function' ||
    typeof api.remove !== 'function'
  ) {
    return null;
  }
  return {
    render: api.render as TurnstileApi['render'],
    reset: api.reset as TurnstileApi['reset'],
    remove: api.remove as TurnstileApi['remove'],
  };
}

function currentTurnstileApi(): TurnstileApi | null {
  if (typeof window === 'undefined') return null;
  return readTurnstileApi(window.turnstile);
}

/** Load Cloudflare Turnstile once. Tests may stub `window.turnstile` and skip the CDN. */
export function loadTurnstile(): Promise<TurnstileApi> {
  const existing = currentTurnstileApi();
  if (existing) return Promise.resolve(existing);
  if (loader) return loader;

  loader = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.turnstile = 'true';
    script.addEventListener('load', () => {
      const api = currentTurnstileApi();
      if (!api) {
        loader = null;
        reject(new Error('Turnstile API is unavailable.'));
        return;
      }
      resolve(api);
    });
    script.addEventListener('error', () => {
      loader = null;
      script.remove();
      reject(new Error('Turnstile script failed to load.'));
    });
    document.head.append(script);
  });

  return loader;
}
