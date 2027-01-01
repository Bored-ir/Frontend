import { join } from 'node:path';
import { preview } from 'vite';

import { projectRoot } from './run.ts';

const uiKitDist = process.argv[2];
if (!uiKitDist || !process.send) throw new Error('Run previews through scripts/playwright.ts.');

// The parent closes the IPC connection on exit, including when it is interrupted.
const shutdown = new Promise<void>((resolve) => process.once('disconnect', resolve));
function serveBuild(outDir: string) {
  return preview({
    root: projectRoot,
    build: { outDir },
    // Browser suites mock their APIs. Keep unmatched requests on the test server.
    preview: { host: '127.0.0.1', port: 0, proxy: {} },
  });
}

const app = await serveBuild(join(projectRoot, 'dist'));
try {
  const uiKit = await serveBuild(uiKitDist);
  try {
    const appUrl = app.resolvedUrls?.local[0];
    const uiKitUrl = uiKit.resolvedUrls?.local[0];
    if (!appUrl || !uiKitUrl) throw new Error('Missing local preview URL.');
    // Vite reports URLs with a trailing slash; consumers compare against URL.origin.
    const appOrigin = new URL(appUrl).origin;
    const uiKitOrigin = new URL(uiKitUrl).origin;
    if (process.connected) process.send(JSON.stringify({ type: 'ready', appOrigin, uiKitOrigin }));
    await shutdown;
  } finally {
    await uiKit.close();
  }
} finally {
  await app.close();
}
