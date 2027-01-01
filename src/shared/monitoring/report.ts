export type Source =
  'render' | 'root' | 'runtime' | 'rejection' | 'query' | 'mutation' | 'session' | 'auth';
const operations = [
  'auth.login',
  'auth.session-restore',
  'auth.captcha',
  'board.load',
  'board.update',
  'task.load',
  'task.write',
] as const;
export type Operation = (typeof operations)[number];

export function monitoringMeta(operation: Operation) {
  return { operation };
}

export function knownOperation(value: unknown) {
  return operations.find((operation) => operation === value);
}

type Reporter = (error: unknown, source: Source, operation?: Operation) => void;

// Keep the HTTP layer independent of the SDK and of the classifier that consumes API errors.
let reporter: Reporter | undefined;

export function registerReporter(next: Reporter) {
  reporter = next;
  return () => {
    if (reporter === next) reporter = undefined;
  };
}

export function reportFailure(error: unknown, source: Source, operation?: Operation) {
  try {
    reporter?.(error, source, operation);
  } catch {
    // Even inspecting a thrown proxy can fail. Never log the original value.
  }
}
