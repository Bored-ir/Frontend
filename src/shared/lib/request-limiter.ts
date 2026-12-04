/** A mounted overview owns one pool; queued and active requests consume cancellation signals. */
export function createRequestLimiter(limit: number) {
  let active = 0;
  const queue: Array<() => void> = [];
  return function run<T>(task: () => Promise<T>, signal: AbortSignal): Promise<T> {
    return new Promise((resolve, reject) => {
      const abort = () => reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      const start = () => {
        signal.removeEventListener('abort', abort);
        if (signal.aborted) {
          abort();
          queue.shift()?.();
          return;
        }
        active += 1;
        void task()
          .then(resolve, reject)
          .finally(() => {
            active -= 1;
            queue.shift()?.();
          });
      };
      if (signal.aborted) {
        abort();
        return;
      }
      if (active < limit) start();
      else {
        signal.addEventListener('abort', abort, { once: true });
        queue.push(start);
      }
    });
  };
}
