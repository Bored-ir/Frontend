import { readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';

// Vite copies public files verbatim; directory reservations must never ship.
export async function removeBuildMarkers(directory: string): Promise<void> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await removeBuildMarkers(path);
    else if (entry.name === '.gitkeep') await unlink(path);
  }
}
