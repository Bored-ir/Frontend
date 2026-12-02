import type { Page } from '@playwright/test';

export function workspaceSprintPicker(page: Page) {
  return page.locator('.sprint-sidebar').getByRole('button', { name: /^Select sprint ·/ });
}

export async function selectWorkspaceSprint(page: Page, sprint: number) {
  const picker = workspaceSprintPicker(page);
  const more = page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', {
    name: 'More',
    exact: true,
  });
  if ((await more.isVisible()) && !(await picker.isVisible())) await more.click();
  await picker.click();
  const recent = page.getByRole('menuitemradio', { name: `Sprint ${sprint}`, exact: true });
  if (await recent.count()) {
    await recent.click();
    return;
  }
  await page.getByRole('menuitem', { name: 'Other sprint…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Select sprint', exact: true });
  await dialog.getByRole('spinbutton', { name: 'Sprint number' }).fill(String(sprint));
  await dialog.getByRole('button', { name: 'View sprint' }).click();
}
