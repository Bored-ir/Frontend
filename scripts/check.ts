import { assertRuntimes, run } from './run.ts';

assertRuntimes();
// Build owns type checking. E2E uses that exact production output without rebuilding.
for (const script of ['format:check', 'lint', 'test:unit', 'build', 'test:e2e', 'check:hygiene']) {
  await run([process.execPath, 'run', script]);
}
