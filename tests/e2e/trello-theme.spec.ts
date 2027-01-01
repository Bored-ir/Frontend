import { expect, test, type Page } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { uiKitPreviewOrigin } from './ui-kit-preview';

async function openThemeMenu(page: Page) {
  await page.locator('.header-avatar-trigger:visible').click();
  await page.getByRole('menuitem', { name: 'Change theme', exact: true }).click();
  return page.getByRole('menu', { name: 'Change theme', exact: true });
}

test('Trello follows the account across refresh and restores the existing palette', async ({
  page,
  isMobile,
}) => {
  const state = await installCatalogMocks(page);
  await loginToCatalog(page);
  const root = page.locator('html');
  const header = page.locator('.app-header');
  const originalBackdrop = await header.evaluate(
    (element) => getComputedStyle(element).backdropFilter,
  );
  const originalMode = await root.getAttribute('data-theme');

  const menu = await openThemeMenu(page);
  await expect(menu.getByRole('menuitemradio')).toHaveText([
    'Warm Stone',
    'Cosmic Blue',
    'Ocean Forest',
    'Trello',
  ]);
  await menu.getByRole('menuitemradio', { name: 'Trello' }).click();
  await expect(root).toHaveAttribute('data-profile-theme', 'trello');
  await expect(header).toHaveCSS('backdrop-filter', 'none');
  await expect(root).toHaveAttribute('data-theme', originalMode ?? 'light');
  expect(state.writes.filter(({ path }) => path.endsWith('/template/'))).toEqual([]);

  const oppositeMode = originalMode === 'dark' ? 'light' : 'dark';
  const modeSaved = page.waitForResponse(
    (response) => response.url().endsWith('/profile/template/') && response.ok(),
  );
  if (isMobile) {
    await page.locator('.header-avatar-trigger:visible').click();
    await page
      .getByRole('menuitem', { name: oppositeMode === 'dark' ? 'Dark mode' : 'Light mode' })
      .click();
  } else {
    await header.getByRole('button', { name: 'Toggle theme' }).click();
  }
  await modeSaved;
  await expect(root).toHaveAttribute('data-theme', oppositeMode);
  await expect
    .poll(() => state.writes.filter(({ path }) => path.endsWith('/template/')).length)
    .toBe(1);
  expect(state.writes.find(({ path }) => path.endsWith('/template/'))?.body).toEqual({
    theme: 'theme_1',
    theme_mode: oppositeMode,
  });
  await page.reload();
  await expect(root).toHaveAttribute('data-profile-theme', 'trello');
  await expect(root).toHaveAttribute('data-theme', oppositeMode);
  const refreshedMenu = await openThemeMenu(page);
  await expect(refreshedMenu.getByRole('menuitemradio', { name: 'Trello' })).toBeChecked();
  await refreshedMenu.getByRole('menuitemradio', { name: 'Warm Stone' }).click();
  await expect(root).toHaveAttribute('data-profile-theme', 'theme_1');
  await expect(header).toHaveCSS('backdrop-filter', originalBackdrop);
});

test('development showcase keeps every surface flat and opaque in both modes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(`${uiKitPreviewOrigin}/dev/trello-theme`);
  await expect(page.getByRole('heading', { name: 'Trello theme showcase' })).toBeVisible();
  const showcase = page.locator('.trello-showcase');
  const header = page.locator('.trello-showcase > header');
  await expect(showcase).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(header).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(header).toHaveCSS('backdrop-filter', 'none');
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
  await expect(showcase).toHaveCSS('background-color', 'rgb(31, 31, 33)');
  await expect(header).toHaveCSS('background-color', 'rgb(36, 37, 40)');
  await expect(header).toHaveCSS('backdrop-filter', 'none');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const panel = dialog.locator('.rounded-modal');
  await expect(panel).toHaveCSS('background-color', 'rgb(36, 37, 40)');
  await expect(panel).toHaveCSS('backdrop-filter', 'none');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Create project', exact: true })).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('tak-ray-theme'))).toBeNull();
});
