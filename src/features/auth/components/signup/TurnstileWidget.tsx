import { useEffect, useRef, useState } from 'react';

import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { authCopy } from '../../lib/auth-copy';
import { loadTurnstile, type TurnstileApi } from '../../lib/load-turnstile';

type TurnstileWidgetProps = {
  siteKey: string;
  resetNonce: number;
  onTokenChange: (token: string) => void;
  language?: Language;
  className?: string;
};

function readTheme(): 'light' | 'dark' {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Cloudflare Turnstile widget. Site key comes from GET /api/accounts/captcha/. */
export function TurnstileWidget({
  siteKey,
  resetNonce,
  onTokenChange,
  language = 'en',
  className,
}: TurnstileWidgetProps) {
  const copy = authCopy(language);
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<TurnstileApi | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    let cancelled = false;
    if (!containerRef.current) return;

    setStatus('loading');
    onTokenChangeRef.current('');

    void loadTurnstile()
      .then((api) => {
        if (cancelled || !containerRef.current) return;
        apiRef.current = api;
        if (widgetIdRef.current) {
          api.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
        widgetIdRef.current = api.render(containerRef.current, {
          sitekey: siteKey,
          language,
          theme: readTheme(),
          callback: (token) => onTokenChangeRef.current(token),
          'expired-callback': () => onTokenChangeRef.current(''),
          'error-callback': () => onTokenChangeRef.current(''),
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          onTokenChangeRef.current('');
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
      const widgetId = widgetIdRef.current;
      const api = apiRef.current;
      widgetIdRef.current = null;
      if (widgetId && api) api.remove(widgetId);
    };
  }, [language, siteKey]);

  useEffect(() => {
    if (resetNonce === 0) return;
    const widgetId = widgetIdRef.current;
    const api = apiRef.current;
    if (!widgetId || !api) return;
    onTokenChangeRef.current('');
    api.reset(widgetId);
  }, [resetNonce]);

  return (
    <div
      dir="ltr"
      className={cn('signup-captcha-turnstile min-h-[4.1rem] min-w-0 overflow-visible', className)}
      aria-busy={status === 'loading'}
    >
      {status === 'loading' ? (
        <p className="mb-2 text-xs text-text-muted">{copy.loadingCaptcha}</p>
      ) : null}
      {status === 'error' ? (
        <p className="text-xs text-danger-foreground" role="alert">
          {copy.captchaUnavailable}
        </p>
      ) : null}
      <div ref={containerRef} />
    </div>
  );
}
