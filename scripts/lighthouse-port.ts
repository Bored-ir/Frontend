import { setTimeout as delay } from 'node:timers/promises';

// Playwright can finish launching before Chromium publishes its DevTools endpoint.
export async function waitForPort(read: () => Promise<string>) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const text = await read();
      if (text.includes('\n')) {
        const port = Number(text.split('\n')[0]);
        if (Number.isInteger(port) && port > 0 && port <= 65535) return port;
        throw new Error('Invalid Chromium debugging port');
      }
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
    }
    await delay(50);
  }
  throw new Error('Chromium did not publish DevToolsActivePort within five seconds');
}
