import { expect, test, vi } from 'vitest';
import { createRequestLimiter } from './request-limiter';
test('bounds concurrency and never starts a canceled queued request', async () => {
  const limit = createRequestLimiter(1);
  let finish: (() => void) | undefined;
  const first = limit(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    new AbortController().signal,
  );
  const controller = new AbortController();
  const task = vi.fn(async () => 'second');
  const second = limit(task, controller.signal);
  controller.abort();
  await expect(second).rejects.toMatchObject({ name: 'AbortError' });
  expect(task).not.toHaveBeenCalled();
  finish?.();
  await first;
  expect(task).not.toHaveBeenCalled();
});
