import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview } from 'vite';

import { uiKitPreviewOrigin } from '../tests/e2e/ui-kit-preview';
import { assertRuntimes, localBinary, projectRoot, run } from './run.ts';

assertRuntimes();
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(projectRoot, '.local/browsers');
const args = process.argv.slice(2);
const command = ['node', localBinary('@playwright/test/cli.js'), ...args];

function serveBuild(port: number, outDir: string) {
  return preview({
    root: projectRoot,
    build: { outDir },
    // Browser suites mock their APIs. Keep unhandled requests on the test server.
    preview: { host: '127.0.0.1', port, strictPort: true, proxy: {} },
  });
}

if (args[0] !== 'test' || args.some((arg) => ['--list', '--help', '-h'].includes(arg))) {
  await run(command);
} else {
  const uiKitDist = await mkdtemp(join(tmpdir(), 'karboard-ui-kit-'));
  const controller = new AbortController();
  const interrupt = () => controller.abort();
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', interrupt);
  try {
    // Enable the internal routes only in the temporary gallery build.
    await build({
      root: projectRoot,
      define: { 'import.meta.env.DEV': 'true' },
      build: { outDir: uiKitDist },
      logLevel: 'warn',
    });
    const uiKit = await serveBuild(Number(new URL(uiKitPreviewOrigin).port), uiKitDist);
    try {
      // Own Vite in this Bun process so both servers close on runner exit.
      const app = await serveBuild(4173, join(projectRoot, 'dist'));
      try {
        await run(command, controller.signal);
      } finally {
        await app.close();
      }
    } finally {
      await uiKit.close();
    }
  } finally {
    process.removeListener('SIGINT', interrupt);
    process.removeListener('SIGTERM', interrupt);
    await rm(uiKitDist, { recursive: true, force: true });
  }
}
