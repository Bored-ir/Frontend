// @vitest-environment node
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkBundleBudget } from './bundle-budget.ts';

test('a deferred chunk counts toward the initial budget only when preloaded', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'frontend-budget-'));
  try {
    const assets = join(dist, 'assets');
    await mkdir(assets);
    await writeFile(join(assets, 'main.js'), 'export const ready = true;');
    await writeFile(join(assets, 'main.css'), 'body { margin: 0 }');
    const chunk = JSON.stringify(Array.from({ length: 120000 }, (_, i) => i));
    await writeFile(join(assets, 'page.js'), chunk);
    const html = '<script src="/assets/main.js"></script><link href="/assets/main.css">';
    const index = join(dist, 'index.html');
    await writeFile(index, html);
    await expect(checkBundleBudget(dist)).resolves.toBeUndefined();
    await writeFile(index, html + '<link rel="modulepreload" href="/assets/page.js">');
    await expect(checkBundleBudget(dist)).rejects.toThrow('initialJs exceeds');
    await writeFile(index, html);
    await writeFile(join(assets, 'other.js'), chunk);
    await expect(checkBundleBudget(dist)).rejects.toThrow('totalJs exceeds');
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
});
