export type Source =
  'render' | 'root' | 'runtime' | 'rejection' | 'query' | 'mutation' | 'session' | 'auth';
type Reporter = (error: unknown, source: Source) => void;

// Keep the HTTP layer independent of the SDK and of the classifier that consumes API errors.
let reporter: Reporter | undefined;

export function registerReporter(next: Reporter) {
  reporter = next;
  return () => {
    if (reporter === next) reporter = undefined;
  };
}

export function reportFailure(error: unknown, source: Source) {
  try {
    reporter?.(error, source);
  } catch {
    // Even inspecting a thrown proxy can fail. Never log the original value.
  }
}
