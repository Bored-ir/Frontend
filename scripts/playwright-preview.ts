import { join } from 'node:path';
import { preview } from 'vite';

import { uiKitPreviewOrigin } from '../tests/e2e/ui-kit-preview';
import { projectRoot } from './run.ts';

const uiKitDist = process.argv[2];
if (!uiKitDist || !process.send) throw new Error('Run previews through scripts/playwright.ts.');

// The parent closes the IPC connection on exit, including when it is interrupted.
const shutdown = new Promise<void>((resolve) => process.once('disconnect', resolve));
function serveBuild(port: number, outDir: string) {
  return preview({
    root: projectRoot,
    build: { outDir },
    // Browser suites mock their APIs. Keep unmatched requests on the test server.
    preview: { host: '127.0.0.1', port, strictPort: true, proxy: {} },
  });
}

const app = await serveBuild(4173, join(projectRoot, 'dist'));
try {
  const uiKit = await serveBuild(Number(new URL(uiKitPreviewOrigin).port), uiKitDist);
  try {
    if (process.connected) process.send('ready');
    await shutdown;
  } finally {
    await uiKit.close();
  }
} finally {
  await app.close();
}
