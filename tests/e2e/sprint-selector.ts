import type { Page } from '@playwright/test';

export function workspaceSprintPicker(page: Page) {
  return page.locator('.sprint-sidebar').getByRole('button', { name: /^Select sprint ·/ });
}

export async function showSprintPicker(page: Page) {
  const picker = workspaceSprintPicker(page);
  await page.locator('.sprint-navigation-toggle').waitFor({ state: 'attached' });
  if (!(await page.locator('.sprint-sidebar').isVisible()))
    await page.locator('.sprint-navigation-toggle').click();
  await picker.waitFor();
  return picker;
}

export async function selectWorkspaceSprint(page: Page, sprint: number) {
  const picker = await showSprintPicker(page);
  await picker.click();
  const dialog = page.getByRole('dialog', { name: 'Select sprint', exact: true });
  const recent = dialog.getByRole('button', { name: new RegExp('^Sprint ' + sprint + '\\b') });
  if (await recent.count()) {
    await recent.click();
    return;
  }
  await dialog.getByRole('textbox', { name: 'Sprint number' }).fill(String(sprint));
  await dialog.getByRole('button', { name: 'View sprint' }).click();
}
