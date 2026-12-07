import { assertRuntimes, run } from './run.ts';

assertRuntimes();
// Build owns type checking. E2E also rebuilds when run on its own.
for (const script of ['format:check', 'lint', 'test:unit', 'build', 'test:e2e', 'check:hygiene']) {
  await run([process.execPath, 'run', script]);
}
