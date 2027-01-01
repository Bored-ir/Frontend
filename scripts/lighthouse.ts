import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { preview } from 'vite';

import { fixtures } from './lighthouse-fixtures.ts';
import { waitForPort } from './lighthouse-port.ts';
import { readSample, summarize } from './lighthouse-report.ts';
import { seo, publicOrigin } from './seo.ts';

const deployed = process.argv.includes('--public');
const baseline = process.argv.includes('--baseline');
if (baseline && deployed) throw new Error('Choose a local baseline or a public audit');
const output = resolve('test-results/lighthouse', baseline ? 'baseline' : '.');
await mkdir(output, { recursive: true });
process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.local/browsers');
const { chromium } = await import('@playwright/test');
const run = promisify(execFile);
async function sample(url: URL, label: string) {
  // Use the same browser launcher as E2E. Chromium owns the ephemeral port,
  // so concurrent runs cannot race to claim it.
  const profile = await mkdtemp(resolve(tmpdir(), 'karboard-lighthouse-'));
  try {
    const context = await chromium.launchPersistentContext(profile, {
      headless: true,
      args: ['--remote-debugging-port=0'],
    });
    try {
      const path = resolve(profile, 'DevToolsActivePort');
      const port = await waitForPort(() => readFile(path, 'utf8'));
      return await audit(url, label, port);
    } finally {
      await context.close();
    }
  } finally {
    // Windows can hold chrome_debug.log briefly after context.close().
    await rm(profile, { recursive: true, maxRetries: 8, retryDelay: 100 });
  }
}

async function audit(url: URL, label: string, port: number) {
  const path = resolve(output, label + '.json');
  await run(
    process.execPath,
    [
      resolve('node_modules/lighthouse/cli/index.js'),
      url.href,
      '--port=' + port,
      '--only-categories=performance,accessibility,best-practices' +
        (url.pathname === '/' ? ',seo' : ''),
      '--quiet',
      '--output=json',
      '--output-path=' + path,
    ],
    {
      windowsHide: true,
      timeout: 90000,
    },
  );
  return readSample(JSON.parse(await readFile(path, 'utf8')), url);
}

async function measure(url: URL, name: string) {
  const samples = [];
  for (let i = 1; i <= 3; i++) samples.push(await sample(url, name + '-' + i));
  const { findings, ...summary } = summarize(samples);
  console.info(name, JSON.stringify(summary));
  if (findings.length) console.info(name + ' inspect ' + name + '-*.json:', findings.join(', '));
  for (const [key, score] of Object.entries(summary)) {
    if (
      ['performance', 'accessibility', 'bestPractices', 'seo'].includes(key) &&
      score < (key === 'seo' ? 100 : 95)
    )
      console.warn(
        '::warning::' + name + ' median Lighthouse ' + key + ' ' + score + ' below target',
      );
  }
  return { name, ...summary, findings };
}

let authenticated = false;
const missingFixtures = new Set<string>();
const server = deployed
  ? null
  : await preview({
      configFile: false,
      build: { outDir: baseline ? '.local/baseline-dist' : 'dist' },
      preview: { host: '127.0.0.1', port: 0, proxy: {} },
      plugins: [
        // The original build served index.html on every route.
        !baseline && seo(),
        {
          name: 'lighthouse-fixtures',
          configurePreviewServer(server) {
            server.middlewares.use('/captcha/test.svg', (_req, res) => {
              res.setHeader('Content-Type', 'image/svg+xml');
              res.end(
                '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><text y="22">TEST</text></svg>',
              );
            });
            server.middlewares.use('/api', (request, response) => {
              const path = request.url?.split('?')[0] ?? '';
              // Shared member avatars: the contract returns 404 when a member has no image, and
              // the client falls back to the initials avatar without reporting an error.
              if (/^\/accounts\/profile\/members\/\d+\/avatar\/$/.test(path)) {
                response.writeHead(404, { 'Content-Type': 'application/json' });
                response.end(JSON.stringify({ detail: 'Member, profile, or avatar not found.' }));
                return;
              }
              const data =
                path === '/accounts/captcha/'
                  ? {
                      provider: 'local',
                      captcha_key: 'test-key',
                      captcha_image: '/captcha/test.svg',
                    }
                  : authenticated
                    ? fixtures.get(path)
                    : undefined;
              if (!data && (authenticated || path !== '/accounts/refresh/'))
                missingFixtures.add(path);
              response.writeHead(data ? 200 : 401, { 'Content-Type': 'application/json' });
              response.end(JSON.stringify(data ?? {}));
            });
          },
        },
      ],
    });
try {
  const origin = deployed ? publicOrigin() : server?.resolvedUrls?.local[0];
  if (!origin) throw new Error('Missing local preview URL');
  const results = [await measure(new URL('/', origin), deployed ? 'public-landing' : 'landing')];
  if (!deployed) {
    results.push(await measure(new URL('/signup', origin), 'signup'));
    results.push(await measure(new URL('/login', origin), 'login'));
    results.push(await measure(new URL('/sprint-board?mode=demo', origin), 'demo-board'));
    authenticated = true;
    results.push(await measure(new URL('/boards/21?sprint=3', origin), 'board'));
    results.push(await measure(new URL('/home', origin), 'home'));
  }
  if (missingFixtures.size)
    throw new Error('Missing Lighthouse fixtures: ' + [...missingFixtures].join(', '));
  await writeFile(
    resolve(output, deployed ? 'public-summary.json' : 'summary.json'),
    JSON.stringify(results, null, 2) + '\n',
  );
} finally {
  await server?.close();
}
