import { readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';

import { assertRuntimes, localBinary, projectRoot, run } from './run.ts';

assertRuntimes();
await run([process.execPath, 'run', 'typecheck']);
await run([process.execPath, '--bun', localBinary('vite/bin/vite.js'), 'build']);

// Vite copies public files verbatim; directory reservations must never ship.
async function removeBuildMarkers(directory: string): Promise<void> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await removeBuildMarkers(path);
    else if (entry.name === '.gitkeep') await unlink(path);
  }
}

await removeBuildMarkers(join(projectRoot, 'dist'));
