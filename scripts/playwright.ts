import { join } from 'node:path';
import { build, preview } from 'vite';

import { assertRuntimes, localBinary, projectRoot, run } from './run.ts';

assertRuntimes();
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(projectRoot, '.local/browsers');
const args = process.argv.slice(2);
const command = ['node', localBinary('@playwright/test/cli.js'), ...args];

if (args[0] !== 'test' || args.some((arg) => ['--list', '--help', '-h'].includes(arg))) {
  await run(command);
} else {
  // Preview serves dist/; rebuild so e2e never runs against a stale production bundle.
  await build({ root: projectRoot, configFile: join(projectRoot, 'vite.config.ts') });
  // Own Vite in this Bun process: Windows shell-tree termination can leave preview running.
  const server = await preview({
    root: projectRoot,
    // Browser suites mock their APIs. Keep unhandled requests on the test server.
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy: {} },
  });
  const controller = new AbortController();
  const interrupt = () => controller.abort();
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', interrupt);
  try {
    await run(command, controller.signal);
  } finally {
    process.removeListener('SIGINT', interrupt);
    process.removeListener('SIGTERM', interrupt);
    await server.close();
  }
}
