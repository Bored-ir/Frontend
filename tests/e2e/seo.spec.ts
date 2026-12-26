import { test, expect } from '@playwright/test';
import { publicOrigin } from '../../scripts/seo';

test('only the marketing document advertises a canonical URL before JavaScript', async ({
  request,
}) => {
  const origin = publicOrigin();
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('Sitemap: ' + origin + '/sitemap.xml');
  const sitemap = await request.get('/sitemap.xml');
  expect((await sitemap.text()).match(/<loc>.*?<\/loc>/g)).toEqual(['<loc>' + origin + '/</loc>']);

  const root = await request.get('/');
  const html = await root.text();
  expect(root.status()).toBe(200);
  expect(html).toContain('rel="canonical" href="' + origin + '/"');
  expect(html).toContain('property="og:url" content="' + origin + '/"');
  expect(html).toContain('name="twitter:image" content="' + origin + '/assets/');
  expect(html).not.toContain('noindex');
  for (const path of [
    '/login',
    '/signup',
    '/invite/test',
    '/boards/21',
    '/home',
    '/sprint-board?mode=demo',
    '/workspaces/10',
    '/profile',
    '/missing-page',
  ]) {
    const response = await request.get(path, { headers: { Accept: 'text/html' } });
    const body = await response.text();
    expect(body, path).toContain('name="robots" content="noindex"');
    expect(body, path).not.toMatch(/canonical|og:|twitter:/);
  }
});

test('landing keeps sections navigable while deferring editors and distant previews', async ({
  page,
}) => {
  const paths: string[] = [];
  page.on('request', (request) => paths.push(new URL(request.url()).pathname));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const preview = page.getByRole('figure', { name: 'KarBoard product preview' });
  await expect(preview).toBeVisible();
  expect(paths.join(' ')).not.toMatch(
    /TaskDetailsPanel-|CreateTaskModal-|LandingRetrospectiveShowcase-|\/api\//,
  );
  await page.keyboard.press('Tab');
  await expect(page.locator('.landing-skip')).toBeFocused();
  await preview.getByRole('button', { name: 'Implement real-time updates' }).click();
  await expect(page.getByRole('dialog', { name: 'Card details' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Card details' })).toBeHidden();
  await page.locator('#retrospective').scrollIntoViewIfNeeded();
  await expect(page.getByRole('figure', { name: 'KarBoard retrospective preview' })).toBeVisible();
});

test('the footer switches language and loads the Persian font on demand', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(fonts).toHaveLength(0);
  await page.locator('.landing-footer-language').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect.poll(() => fonts.some((url) => url.includes('vazirmatn'))).toBe(true);
});
