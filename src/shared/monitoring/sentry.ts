import type { MonitoringConfig } from '../config/env';
import { classify } from './error-policy';
import { registerReporter, reportFailure, type Source } from './report';

export const reactErrorHandlers = {
  onCaughtError: (error: unknown) => reportFailure(error, 'render'),
  onUncaughtError: (error: unknown) => reportFailure(error, 'root'),
};

export function startMonitoring(config: MonitoringConfig | undefined) {
  if (!config) return;
  const seen = new WeakSet<object>();
  const recent = new Map<string, number>();
  // Install capture synchronously. Only the safe diagnostic waits for SDK loading.
  let transport: Promise<ReturnType<typeof import('./transport').createSender>> | undefined;
  const unregister = registerReporter((error, source: Source) => {
    const failure = classify(error, source);
    if (!failure) return;
    if (typeof error === 'object' && error !== null) {
      if (seen.has(error)) return;
      seen.add(error);
    }
    const status = typeof failure === 'number' ? failure : undefined;
    const category = typeof failure === 'number' ? 'ServerError' : failure;
    const fingerprint = [source, category, String(status ?? '')];
    const key = fingerprint.join('/');
    const now = Date.now();
    if (now < (recent.get(key) ?? 0)) return;
    recent.set(key, now + 10000);
    const event = {
      platform: 'javascript',
      timestamp: now / 1000,
      environment: config.environment,
      release: config.release,
      level: source === 'root' ? ('fatal' as const) : ('error' as const),
      exception: { values: [{ type: category, value: source }] },
      tags: { service: 'frontend', source, category, ...(status ? { status } : {}) },
      fingerprint,
    };
    transport ??= import('./transport').then((sdk) => sdk.createSender(config.dsn));
    void transport
      .then((send) => send?.(event))
      .catch(() => {
        transport = undefined;
      });
  });
  const onError = (event: ErrorEvent) => {
    if (event.error != null) reportFailure(event.error, 'runtime');
  };
  const onRejection = (event: PromiseRejectionEvent) => reportFailure(event.reason, 'rejection');
  try {
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
  } catch {
    // A restricted host can reject global listeners. Keep React and API capture available.
  }
  return () => {
    unregister();
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}
