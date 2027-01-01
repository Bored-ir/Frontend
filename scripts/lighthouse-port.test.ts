import { expect, test, vi } from 'vitest';
import { waitForPort } from './lighthouse-port';

test('waits for the Chromium port file and a complete first line', async () => {
  const read = vi
    .fn<() => Promise<string>>()
    .mockRejectedValueOnce(Object.assign(new Error(), { code: 'ENOENT' }))
    .mockResolvedValueOnce('12')
    .mockResolvedValueOnce('12345\n/devtools/browser/');
  await expect(waitForPort(read)).resolves.toBe(12345);
  await expect(waitForPort(async () => '70000\n')).rejects.toThrow(/Invalid/);
  await expect(
    waitForPort(async () => {
      throw new Error('denied');
    }),
  ).rejects.toThrow('denied');
});
