import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';

import { removeBuildMarkers } from './build-markers.ts';
import { assertRuntimes, localBinary, projectRoot, run } from './run.ts';

assertRuntimes();
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(projectRoot, '.local/browsers');
const args = process.argv.slice(2);
const command = ['node', localBinary('@playwright/test/cli.js'), ...args];

async function runE2E() {
  const controller = new AbortController();
  const interrupt = () => controller.abort();
  const onSigint = () => {
    process.exitCode ??= 130;
    interrupt();
  };
  const onSigterm = () => {
    process.exitCode ??= 143;
    interrupt();
  };
  process.on('SIGINT', onSigint);
  process.on('SIGTERM', onSigterm);
  let uiKitDist: string | undefined;
  try {
    await build({ root: projectRoot });
    await removeBuildMarkers(join(projectRoot, 'dist'));
    controller.signal.throwIfAborted();
    uiKitDist = await mkdtemp(join(tmpdir(), 'karboard-ui-kit-'));
    await build({
      root: projectRoot,
      define: { 'import.meta.env.DEV': 'true' },
      build: { outDir: uiKitDist, emptyOutDir: true },
      logLevel: 'warn',
    });
    await removeBuildMarkers(uiKitDist);
    controller.signal.throwIfAborted();

    // Vite owns its process signal handlers. Keep them out of the runner so cleanup can finish.
    const { promise: ready, resolve } = Promise.withResolvers<{
      appOrigin: string;
      uiKitOrigin: string;
    }>();
    const previews = Bun.spawn(
      [process.execPath, join(projectRoot, 'scripts/playwright-preview.ts'), uiKitDist],
      {
        stdin: 'ignore',
        stdout: 'inherit',
        stderr: 'inherit',
        ipc: (message) => {
          if (typeof message !== 'string') return;
          const payload = JSON.parse(message) as {
            type?: string;
            appOrigin?: string;
            uiKitOrigin?: string;
          };
          if (payload.type === 'ready' && payload.appOrigin && payload.uiKitOrigin)
            resolve({ appOrigin: payload.appOrigin, uiKitOrigin: payload.uiKitOrigin });
        },
      },
    );
    try {
      const origins = await Promise.race([
        ready,
        previews.exited.then((code) => {
          throw new Error(`Vite previews exited before startup with status ${code}.`);
        }),
      ]);
      controller.signal.throwIfAborted();
      await run(command, controller.signal, {
        PLAYWRIGHT_BASE_URL: origins.appOrigin,
        PLAYWRIGHT_UI_KIT_BASE_URL: origins.uiKitOrigin,
      });
    } finally {
      previews.disconnect();
      await previews.exited;
    }
    const code = await previews.exited;
    if (code !== 0) throw new Error(`Vite previews exited with status ${code}.`);
  } catch (error) {
    if (!controller.signal.aborted) throw error;
  } finally {
    process.off('SIGINT', onSigint);
    process.off('SIGTERM', onSigterm);
    if (uiKitDist) await rm(uiKitDist, { recursive: true, force: true });
  }
}

if (args[0] !== 'test' || args.some((arg) => ['--list', '--help', '-h'].includes(arg))) {
  await run(command);
} else {
  await runE2E();
}
