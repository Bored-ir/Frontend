import type { Page } from '@playwright/test';

export async function selectHeaderSetting(page: Page, setting: 'theme' | 'language') {
  const header = page.locator('.app-header');
  const button = header.getByRole('button', {
    name: setting === 'theme' ? 'Toggle theme' : 'Switch language to Persian',
    exact: true,
  });
  if (await button.isVisible()) {
    await button.click();
    return;
  }

  await header.getByRole('button', { name: 'Account menu', exact: true }).click();
  await page
    .getByRole('menuitem', {
      name: setting === 'theme' ? 'Dark mode' : 'Switch language to Persian',
      exact: true,
    })
    .click();
}
