import { expect, test } from 'vitest';
import { readSample, summarize } from './lighthouse-report';
import { publicOrigin } from './seo';

const origin = 'https://example.test';
const category = { score: 1, auditRefs: [] };
const metric = { numericValue: 0 };
function sample(path: string, score: number) {
  const url = new URL(path, origin);
  return readSample(
    {
      finalDisplayedUrl: url.href,
      categories: {
        performance: { score, auditRefs: [{ id: 'paint', weight: 1 }] },
        accessibility: category,
        'best-practices': category,
        ...(path === '/' ? { seo: category } : {}),
      },
      audits: {
        paint: { score: 0, title: 'Paint' },
        'largest-contentful-paint': metric,
        'total-blocking-time': metric,
        'cumulative-layout-shift': metric,
        'network-requests': {
          details: {
            items: [
              { url: url.href, statusCode: 200, transferSize: 15 },
              { url: origin + '/assets/code.js', transferSize: 10, statusCode: 200 },
              { url: 'data:image/png,', statusCode: 200, transferSize: 0 },
            ],
          },
        },
      },
    },
    url,
  );
}
test('reports mobile medians, findings and HTTP transfers without requiring private SEO', () => {
  const samples = [1, 0.65, 0.94].map((score) => sample('/login', score));
  expect(summarize(samples)).toEqual({
    performance: 94,
    accessibility: 100,
    bestPractices: 100,
    lcp: 0,
    tbt: 0,
    cls: 0,
    bytes: 25,
    assetBytes: 10,
    requests: 2,
    findings: ['paint (Paint)'],
  });
  expect(sample('/', 1).scores.seo).toBe(1);
  expect(() => summarize(samples.slice(1))).toThrow();
  expect(() => sample('/home', 1)).toThrow(/fixture/);
  expect(() => sample('/boards/21?sprint=3', 1)).toThrow(/fixture/);
});
test('canonical configuration accepts only HTTPS origins', () => {
  expect(publicOrigin(origin + '/')).toBe(origin);
  for (const invalid of [
    'http://example.test',
    origin + '/home',
    origin + '?q=1',
    'https://user@example.test',
    origin + '#fragment',
  ])
    expect(() => publicOrigin(invalid)).toThrow();
});
