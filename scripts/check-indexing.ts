import assert from 'node:assert/strict';
import { publicOrigin } from './seo.ts';

const canonical = publicOrigin() + '/';
const target = process.argv[2] ?? canonical;
async function check(path: string, status = 200) {
  const response = await fetch(new URL(path, target), {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, status, path);
  return { headers: response.headers, body: await response.text() };
}
const root = await check('/');
assert.equal((await check('/index.html', 308)).headers.get('location'), '/');
assert.ok(root.body.includes('rel="canonical" href="' + canonical + '"'));
assert.doesNotMatch(root.body, /noindex/i);
assert.doesNotMatch(root.headers.get('x-robots-tag') ?? '', /noindex/i);
assert.ok((await check('/robots.txt')).body.includes('Sitemap: ' + canonical + 'sitemap.xml'));
assert.deepEqual((await check('/sitemap.xml')).body.match(/<loc>.*?<\/loc>/g), [
  '<loc>' + canonical + '</loc>',
]);
for (const path of [
  '/login',
  '/signup',
  '/home',
  '/profile',
  '/workspaces',
  '/boards',
  '/sprint-board?mode=demo',
  '/missing-page',
]) {
  const { headers, body } = await check(path, path === '/missing-page' ? 404 : 200);
  assert.match(headers.get('x-robots-tag') ?? '', /noindex/i, path);
  assert.match(body, /name="robots" content="noindex"/, path);
  assert.doesNotMatch(body, /rel="canonical"|property="og:/, path);
}
await check('/assets/missing-file.js', 404);
console.info('Public metadata, private indexing directives and HTTP statuses passed.');
