import { join } from 'node:path';

import { removeBuildMarkers } from './build-markers.ts';
import { assertRuntimes, localBinary, projectRoot, run } from './run.ts';

assertRuntimes();
await run([process.execPath, 'run', 'typecheck']);
await run([process.execPath, '--bun', localBinary('vite/bin/vite.js'), 'build']);

await removeBuildMarkers(join(projectRoot, 'dist'));
