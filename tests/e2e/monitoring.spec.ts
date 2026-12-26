import { expect, test } from '@playwright/test';

test('synthetic build reports a runtime failure only on its configured origin', async ({
  page,
  baseURL,
}) => {
  const origin = 'https://monitoring.invalid';
  const enabled = process.env.VITE_SENTRY_ORIGIN === origin;
  const envelopes: string[] = [];
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === 'https://ingest.invalid') {
      envelopes.push(route.request().postData() ?? '');
      await route.fulfill({
        status: 200,
        body: '{}',
        headers: { 'Access-Control-Allow-Origin': origin },
      });
    } else if (url.pathname.startsWith('/api/')) {
      await route.fulfill({ status: 401, json: {} });
    } else if (url.origin === origin && baseURL) {
      const response = await page.request.get(new URL(url.pathname, baseURL).href);
      await route.fulfill({ response });
    } else if (url.origin === baseURL) {
      await route.continue();
    } else await route.abort();
  });
  await page.goto(enabled ? origin + '/login' : '/login');
  await expect(page.locator('#root')).not.toBeEmpty();
  await page.evaluate(() => {
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('private synthetic text') }));
  });
  if (enabled) {
    await expect.poll(() => envelopes.length).toBe(1);
    expect(envelopes[0]).toContain('"source":"runtime"');
    expect(envelopes[0]).toContain('"environment":"staging"');
    expect(envelopes[0]).not.toContain('private');
  } else {
    expect(envelopes).toHaveLength(0);
  }
});
