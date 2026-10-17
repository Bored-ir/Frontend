import { join } from 'node:path';

import { assertRuntimes, localBinary, projectRoot, run } from './run.ts';

assertRuntimes();
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(projectRoot, '.local/browsers');
await run(['node', localBinary('@playwright/test/cli.js'), ...process.argv.slice(2)]);
