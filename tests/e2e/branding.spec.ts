import { expect, test, type Locator } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';

test('auth and workspace surfaces display the favicon artwork as the KarBoard mark', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await page.goto('/login');
  const favicon = await page
    .locator('link[rel="icon"]')
    .evaluate((icon: HTMLLinkElement) => icon.href);
  const response = await page.request.get(favicon);
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('image/png');

  async function expectMark(mark: Locator) {
    await expect(mark).toBeVisible();
    await expect
      .poll(() =>
        mark.evaluate((image: HTMLImageElement) => (image.naturalWidth > 0 ? image.src : null)),
      )
      .toBe(favicon);
  }

  for (const route of ['/login', '/signup', '/reset-password']) {
    if (route !== '/login') await page.goto(route);
    await expectMark(page.locator('img[src*="karboard-mark"]'));
  }

  await loginToCatalog(page, '/workspaces/10');
  if (isMobile) await page.locator('.catalog-shell-mobile-navigation').click();
  await expectMark(page.locator('.catalog-sidebar:visible .sidebar-brand img'));
  if (isMobile) {
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  }

  await page.getByRole('link', { name: /Software Engineering.*Build a better/ }).click();
  if (isMobile) {
    await expectMark(page.locator('.sprint-mobile-brand img'));
    await page.locator('.sprint-navigation-toggle').click();
  } else {
    await page.locator('.sprint-navigation-close').click();
    await expect(page.locator('.sprint-sidebar')).toHaveAttribute('data-collapsed', 'true');
  }
  await expectMark(page.locator('.sprint-sidebar .sidebar-brand img'));
});
