import { execFile } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { preview } from 'vite';
import { z } from 'zod/mini';

const output = resolve('test-results/lighthouse');
await mkdir(output, { recursive: true });
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.local/browsers');
const { chromium } = await import('@playwright/test');
const run = promisify(execFile);
const metric = z.object({ numericValue: z.number() });
const report = z.object({
  categories: z.object({ performance: z.object({ score: z.number() }) }),
  audits: z.object({
    'largest-contentful-paint': metric,
    'total-blocking-time': metric,
    'cumulative-layout-shift': metric,
  }),
});

async function sample(url: URL, label: string) {
  const path = resolve(output, label + '.json');
  await run(
    process.execPath,
    [
      resolve('node_modules/lighthouse/cli/index.js'),
      url.href,
      '--chrome-flags=--headless --disable-extensions',
      '--only-categories=performance',
      '--quiet',
      '--output=json',
      '--output-path=' + path,
    ],
    {
      windowsHide: true,
      timeout: 90000,
      env: { ...process.env, CHROME_PATH: chromium.executablePath() },
    },
  );
  return report.parse(JSON.parse(await readFile(path, 'utf8')));
}

async function measure(url: URL, name: string) {
  const samples = [];
  for (let i = 1; i <= 3; i++) samples.push(await sample(url, name + '-' + i));
  function median(values: number[]) {
    const middle = values.sort((a, b) => a - b)[1];
    if (middle === undefined) throw new Error('Missing Lighthouse run');
    return middle;
  }
  const score = Math.round(100 * median(samples.map((r) => r.categories.performance.score)));
  const timings = samples.map((r) => r.audits);
  const lcp = median(timings.map((r) => r['largest-contentful-paint'].numericValue));
  const tbt = median(timings.map((r) => r['total-blocking-time'].numericValue));
  const cls = median(timings.map((r) => r['cumulative-layout-shift'].numericValue));
  console.info(name, { score, lcp, tbt, cls });
  if (score < 95)
    console.warn(
      '::warning::' + name + ' median Lighthouse performance ' + score + ' is below the 95 target.',
    );
}

const server = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 0, proxy: {} },
  plugins: [
    {
      name: 'anonymous-performance-session',
      configurePreviewServer(server) {
        server.middlewares.use('/api', (_request, response) => {
          response.writeHead(401, { 'Content-Type': 'application/json' });
          response.end('{}');
        });
      },
    },
  ],
});
try {
  const origin = server.resolvedUrls?.local[0];
  if (!origin) throw new Error('Missing local preview URL');
  await measure(new URL('/login', origin), 'login');
  await measure(new URL('/sprint-board?mode=demo', origin), 'demo-board');
} finally {
  await server.close();
}
