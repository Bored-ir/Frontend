import { z } from 'zod/mini';

const metric = z.object({ numericValue: z.number() });
const category = z.object({
  score: z.number(),
  auditRefs: z.array(z.object({ id: z.string(), weight: z.number() })),
});
const audit = z.object({ title: z.string(), score: z.nullable(z.number()) });
const network = z.object({
  details: z.object({
    items: z.array(
      z.object({
        url: z.string(),
        transferSize: z.number(),
        statusCode: z.number(),
      }),
    ),
  }),
});

export function readSample(input: unknown, url: URL) {
  const { finalDisplayedUrl, categories, audits } = z
    .object({
      finalDisplayedUrl: z.string(),
      categories: z.object({
        performance: category,
        accessibility: category,
        'best-practices': category,
        seo: z.optional(category),
      }),
      audits: z.record(z.string(), z.unknown()),
    })
    .parse(input);
  if (finalDisplayedUrl !== url.href)
    throw new Error('Unexpected navigation while auditing ' + url.pathname);
  const scores = {
    performance: categories.performance.score,
    accessibility: categories.accessibility.score,
    bestPractices: categories['best-practices'].score,
    ...(url.pathname === '/' ? { seo: category.parse(categories.seo).score } : {}),
  };
  const findings: string[] = [];
  for (const group of Object.values(categories)) {
    for (const ref of group?.auditRefs ?? []) {
      if (!ref.weight) continue;
      const result = audit.parse(audits[ref.id]);
      if (result.score !== null && result.score < 1)
        findings.push(ref.id + ' (' + result.title + ')');
    }
  }
  const items = network
    .parse(audits['network-requests'])
    .details.items.filter((item) => /^https?:/.test(item.url));
  const required =
    url.pathname === '/home'
      ? '/api/boards/dashboard/'
      : url.pathname === '/boards/21'
        ? '/api/boards/21/lists/'
        : null;
  if (
    required &&
    !items.some((item) => new URL(item.url).pathname === required && item.statusCode === 200)
  )
    throw new Error('Missing successful fixture request ' + required);
  const bytes = (pattern: RegExp) =>
    items.reduce(
      (sum, item) => sum + (pattern.test(new URL(item.url).pathname) ? item.transferSize : 0),
      0,
    );
  return {
    scores,
    findings,
    lcp: metric.parse(audits['largest-contentful-paint']).numericValue,
    tbt: metric.parse(audits['total-blocking-time']).numericValue,
    cls: metric.parse(audits['cumulative-layout-shift']).numericValue,
    bytes: bytes(/./),
    assetBytes: bytes(/^\/assets\//),
    requests: items.length,
  };
}

export function summarize(samples: ReturnType<typeof readSample>[]) {
  function median(values: number[]) {
    const middle = values.sort((a, b) => a - b)[1];
    if (values.length !== 3 || middle === undefined)
      throw new Error('Expected three Lighthouse samples');
    return middle;
  }
  const score = (key: keyof (typeof samples)[number]['scores']) =>
    Math.round(100 * median(samples.map((s) => z.number().parse(s.scores[key]))));
  const value = (key: 'lcp' | 'cls' | 'tbt' | 'bytes' | 'assetBytes' | 'requests') =>
    median(samples.map((s) => s[key]));
  return {
    performance: score('performance'),
    accessibility: score('accessibility'),
    bestPractices: score('bestPractices'),
    ...(samples[0]?.scores.seo !== undefined ? { seo: score('seo') } : {}),
    lcp: Math.round(value('lcp')),
    cls: Number(value('cls').toFixed(4)),
    tbt: Math.round(value('tbt')),
    bytes: value('bytes'),
    assetBytes: value('assetBytes'),
    requests: value('requests'),
    findings: [...new Set(samples.flatMap((s) => s.findings))],
  };
}
