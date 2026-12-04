import { expect, test } from '@playwright/test';
import { boardTask, cardDetails, closeCardDetails, openBoardTask } from './card-details';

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
  await expect(boardTask(page, 'Implement real-time updates')).toBeVisible();
  await search.fill('');
  await page.keyboard.press('Escape');

  const task = boardTask(page, 'Implement real-time updates');
  const panel = cardDetails(page);
  await openBoardTask(page, 'Implement real-time updates');
  await expect(panel).toBeVisible();
  await closeCardDetails(panel);
  await expect(panel).toHaveCount(0);
  await expect(task).toBeFocused();

  await page.getByRole('button', { name: 'Actions for KB-101', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Move to Review', exact: true }).click();
  await expect(task).toBeFocused();
  await expect(
    page
      .getByRole('region', { name: 'Review', exact: true })
      .locator('.sprint-task-card__open', { hasText: 'Implement real-time updates' }),
  ).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(task).toBeFocused();
});
