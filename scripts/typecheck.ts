import { assertRuntimes, localBinary, run } from './run.ts';

assertRuntimes();
for (const project of ['tsconfig.app.json', 'tsconfig.tools.json']) {
  await run(['node', localBinary('typescript/bin/tsc'), '--project', project, '--noEmit']);
}
