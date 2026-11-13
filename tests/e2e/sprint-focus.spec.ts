import { expect, test } from '@playwright/test';

test('search and task focus survive closing details and transferring a card to another list', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sprint-board?mode=demo&theme=dark');
  await expect(page.getByRole('region', { name: 'Sprint board lists' })).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Search board tasks' });
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await search.fill('101');
  await expect(
    page.getByRole('button', { name: 'Implement real-time updates', exact: true }),
  ).toBeVisible();
  await search.fill('');

  const task = page.getByRole('button', { name: 'Implement real-time updates', exact: true });
  const panel = page.getByRole('complementary', { name: 'Task details' });
  await task.click();
  await panel.getByRole('button', { name: 'Close task details', exact: true }).click();
  await expect(task).toBeFocused();

  await page.getByRole('button', { name: 'Actions for KB-101', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Move to Review', exact: true }).click();
  await expect(task).toBeFocused();
  await expect(
    page
      .getByRole('region', { name: 'Review', exact: true })
      .getByRole('button', { name: 'Implement real-time updates', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(task).toBeFocused();
});
