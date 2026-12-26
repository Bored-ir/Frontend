import type { Page } from '@playwright/test';

export function workspaceSprintPicker(page: Page) {
  return page.locator('.sprint-topbar').getByRole('button', { name: /^Select sprint ·/ });
}

export async function selectWorkspaceSprint(page: Page, sprint: number) {
  const picker = workspaceSprintPicker(page);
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
