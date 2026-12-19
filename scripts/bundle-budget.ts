import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Decimal bytes, summed after compressing each response separately.
const budgets = {
  initialJs: 150_000,
  initialCss: 21_000,
  totalJs: 385_000,
  totalCss: 39_000,
};

export async function checkBundleBudget(dist: string) {
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  const totals = { initialJs: 0, initialCss: 0, totalJs: 0, totalCss: 0 };
  const assets = join(dist, 'assets');
  for (const name of await readdir(assets)) {
    if (!/\.(js|css)$/.test(name)) continue;
    const js = name.endsWith('.js');
    const size = gzipSync(await readFile(join(assets, name))).length;
    totals[js ? 'totalJs' : 'totalCss'] += size;
    // Vite emits static imports as modulepreload links alongside the entry script.
    if (html.includes(`"/assets/${name}"`)) totals[js ? 'initialJs' : 'initialCss'] += size;
  }

  const failures: string[] = [];
  for (const key of ['initialJs', 'initialCss', 'totalJs', 'totalCss'] as const) {
    const value = totals[key];
    const limit = budgets[key];
    console.info(`${key} gzip: ${value} / ${limit} bytes`);
    if (!value) failures.push(`Missing ${key}. Check the Vite asset paths in index.html.`);
    else if (value > limit)
      failures.push(`${key} exceeds its gzip budget by ${value - limit} bytes.`);
  }
  if (failures.length) throw new Error(failures.join('\n'));
}
