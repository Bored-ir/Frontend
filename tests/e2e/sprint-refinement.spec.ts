import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  boardTask,
  cardDetails,
  closeCardDetails,
  fillComment,
  openBoardTask,
} from './card-details';

async function openBoard(page: Page) {
  await page.goto('/sprint-board?mode=demo&theme=dark');
  await expect(page.getByRole('heading', { name: 'Sprint 09 ACTIVE', exact: true })).toBeVisible();
}
async function collapseOverview(page: Page) {
  const heading = page.getByRole('heading', { name: 'Sprint 09 ACTIVE', exact: true });
  await heading.dispatchEvent('wheel', { deltaY: 65 });
  await expect(page.locator('.sprint-summary-fold')).toHaveCSS('height', '0px');
}
async function addList(page: Page, name: string) {
  await page.locator('.sprint-add-list').click();
  const modal = page.getByRole('dialog', { name: 'Add list', exact: true });
  await modal.getByLabel('List name').fill(name);
  await modal.getByRole('button', { name: 'Add list', exact: true }).click();
  await expect(modal).toBeHidden();
}
async function taskIds(page: Page, column: string) {
  return page
    .locator(`[data-column-id="${column}"] .sprint-sortable-task`)
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-task-id')));
}
async function drag(page: Page, handle: Locator, target: Locator, screenshot?: string) {
  await handle.scrollIntoViewIfNeeded();
  const start = await handle.boundingBox();
  expect(start).not.toBeNull();
  if (!start) throw new Error('Drag targets must have geometry.');
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 + 8, start.y + start.height / 2, { steps: 3 });
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'true');
  if (screenshot) await page.screenshot({ path: screenshot, scale: 'css' });
  const finish = await target.boundingBox();
  if (!finish) throw new Error('Drop target must have geometry.');
  await page.mouse.move(finish.x + finish.width / 2, finish.y + finish.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'false');
}

test('description save, cancel, empty values and per-task drafts update the selected entity', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  await openBoardTask(page, 'Implement real-time updates');
  const details = cardDetails(page);
  const description = details.locator('.card-details-section').filter({ hasText: 'Description' });
  const original = await description.locator('.card-description-frame').innerText();
  await description.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = description.getByRole('textbox', { name: 'Card description' });
  await expect(editor).toHaveValue(original.trim());
  await editor.fill('First task draft Persian: توضیحات');
  await page.screenshot({ path: info.outputPath('description-editing.png'), scale: 'css' });
  await closeCardDetails(details);
  await openBoardTask(page, 'Refactor authentication middleware');
  await expect(description.getByRole('textbox', { name: 'Card description' })).toHaveCount(0);
  await description.getByRole('button', { name: 'Edit', exact: true }).click();
  await description.getByRole('textbox', { name: 'Card description' }).fill('Discarded');
  await description.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(description).not.toContainText('Discarded');
  await closeCardDetails(details);
  await openBoardTask(page, 'Implement real-time updates');
  await expect(description.getByRole('textbox', { name: 'Card description' })).toHaveValue(
    'First task draft Persian: توضیحات',
  );
  await description.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(description.locator('.card-description-frame')).toContainText('First task draft');
  await page.keyboard.press('Escape');
  await openBoardTask(page, 'Implement real-time updates');
  await expect(description.locator('.card-description-frame')).toContainText('First task draft');
  await description.getByRole('button', { name: 'Edit', exact: true }).click();
  await description.getByRole('textbox', { name: 'Card description' }).fill('');
  await description.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(description).toContainText('No description added yet.');
});

test('navigation expansion reuses the full sidebar, dismisses safely and returns focus', async ({
  page,
  isMobile,
}, info) => {
  await openBoard(page);
  await openBoardTask(page, 'Implement real-time updates');
  if (!isMobile) await page.locator('.sprint-navigation-close').click();
  const opener = page.locator('.sprint-navigation-toggle');
  await opener.click();
  const nav = isMobile
    ? page.getByRole('dialog', { name: 'Workspace', exact: true })
    : page.locator('.sprint-navigation-slot');
  await expect(nav.locator('.floating-sidebar')).toHaveCount(1);
  await expect(
    nav.getByRole('navigation', { name: 'Workspace', exact: true }).getByRole('link'),
  ).toHaveText([
    'Home',
    'My Boards',
    'Sprint Board',
    'Retrospective',
    'Burndown Chart',
    'Activity Logs',
    'Landing page',
  ]);
  await nav.getByRole('button', { name: 'Profile menu' }).click();
  await page.getByRole('menuitem', { name: 'View profile', exact: true }).click();
  const profile = page.getByRole('dialog', { name: 'View profile', exact: true });
  await expect(profile).toContainText('Aria Chen');
  await page.keyboard.press('Escape');
  await expect(profile).toBeHidden();
  await expect(nav.getByRole('button', { name: 'Profile menu' })).toBeFocused();
  await nav.screenshot({ path: info.outputPath('expanded-sidebar.png'), scale: 'css' });
  if (isMobile) {
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
  } else {
    await nav.getByRole('button', { name: 'Close navigation', exact: true }).click();
    await expect(nav.locator('.floating-sidebar')).toHaveAttribute('data-collapsed', 'true');
  }
  await expect(opener).toBeFocused();
  await expect(cardDetails(page)).toBeVisible();
  await opener.click();
  if (isMobile) {
    await nav
      .getByRole('button', { name: 'Close dialog overlay' })
      .click({ position: { x: 350, y: 100 } });
    await expect(nav).toBeHidden();
  } else {
    await opener.click();
    await expect(nav.locator('.floating-sidebar')).toHaveAttribute('data-collapsed', 'true');
  }
  await expect(opener).toBeFocused();
});

async function openOverflowingBoard(page: Page) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  await addList(page, 'Empty destination');
  await addList(page, 'Extra list A');
  await addList(page, 'Extra list B');
  await addList(page, 'Another empty list');
  const viewport = page.locator('.sprint-columns');
  await viewport.evaluate((node) => {
    node.scrollLeft = 0;
  });
  expect(await viewport.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  return viewport;
}

test('minimum-width columns scroll locally on an overflowing board', async ({ page }, info) => {
  const viewport = await openOverflowingBoard(page);
  await expect(page.locator('.sprint-column-slot')).toHaveCount(8);
  const widths = await page
    .locator('.sprint-column-slot')
    .evaluateAll((nodes) => nodes.map((node) => node.clientWidth));
  expect(widths.every((width) => width === 260)).toBe(true);
  await viewport.hover();
  await page.mouse.wheel(400, 0);
  await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  await viewport.evaluate((node) => {
    node.scrollLeft = node.scrollWidth;
  });
  await expect(page.getByRole('region', { name: 'Another empty list', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('horizontal-columns.png'), scale: 'css' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('pointer card drags reorder and change lists on an overflowing board without opening details', async ({
  page,
}, info) => {
  await openOverflowingBoard(page);
  await collapseOverview(page);
  await drag(
    page,
    page.getByRole('button', { name: 'Drag task: KB-104', exact: true }),
    page.locator('[data-task-id="112"]'),
    info.outputPath('dragging-card.png'),
  );
  await expect.poll(() => taskIds(page, '1')).toEqual(['112', '104', '118']);
  await drag(
    page,
    page.getByRole('button', { name: 'Drag task: KB-104', exact: true }),
    page.locator('[data-task-id="101"]'),
  );
  await expect.poll(async () => (await taskIds(page, '2')).includes('104')).toBe(true);
  await expect(page.getByRole('dialog', { name: 'Card details' })).toBeHidden();
  await expect(page.locator('.sprint-board-content')).toHaveAttribute(
    'data-overview-collapsed',
    'true',
  );
});

test('pointer list drags reorder an overflowing board', async ({ page }, info) => {
  await openOverflowingBoard(page);
  await collapseOverview(page);
  await drag(
    page,
    page.getByRole('button', { name: 'Drag list: To Do', exact: true }),
    page.getByRole('button', { name: 'Drag list: In Progress', exact: true }),
    info.outputPath('dragging-column.png'),
  );
  await expect(page.locator('.sprint-column-slot').first()).not.toHaveAttribute(
    'data-column-id',
    '1',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('cards drop into an empty list and still open the correct details', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  await addList(page, 'Empty destination');
  const empty = page.getByRole('region', { name: 'Empty destination', exact: true });
  for (let index = 0; index < 4; index++) {
    await empty.getByRole('button', { name: 'Empty destination actions', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Move list earlier', exact: true }).click();
  }
  await page.locator('.sprint-columns').evaluate((node) => {
    node.scrollLeft = 0;
  });
  await drag(
    page,
    page.getByRole('button', { name: 'Drag task: KB-104', exact: true }),
    empty.locator('p'),
  );
  await expect(empty.locator('[data-task-id="104"]')).toHaveCount(1);
  await empty.getByRole('button', { name: 'Design onboarding flow', exact: true }).click();
  await expect(
    cardDetails(page).getByRole('button', { name: 'Design onboarding flow', exact: true }),
  ).toBeVisible();
});

test('keyboard handles and menu alternatives preserve ordering and cancel a drag', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'PR #64: cancellation intermittently left the card reordered on mobile.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  const key = isMobile ? 'KB-101' : 'KB-104';
  const column = isMobile ? '2' : '1';
  const before = await taskIds(page, column);
  const reordered = [before[1], before[0], ...before.slice(2)];
  const handle = page.getByRole('button', { name: `Drag task: ${key}`, exact: true });
  const nextCard = page.locator(`[data-column-id="${column}"] [data-task-id="${before[1]}"]`);
  const previewReordered = () =>
    expect
      .poll(async () => {
        // The drag library may replace the highlight with its optimistic position preview.
        const highlighted = (await nextCard.getAttribute('data-drop-target')) === 'true';
        return highlighted || (await taskIds(page, column))[0] === before[1];
      })
      .toBe(true);
  await handle.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'true');
  await page.keyboard.press('ArrowDown');
  await previewReordered();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'false');
  await expect.poll(() => taskIds(page, column)).toEqual(before);
  await handle.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'true');
  await page.keyboard.press('ArrowDown');
  await previewReordered();
  await page.keyboard.press('Space');
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'false');
  await expect.poll(() => taskIds(page, column)).toEqual(reordered);
  await expect(handle).toBeFocused();
  const actions = page.getByRole('button', { name: `Actions for ${key}`, exact: true });
  await actions.click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  const moveToReview = menu.getByRole('menuitem', { name: 'Move to Review', exact: true });
  await expect(moveToReview).toBeEnabled();
  await moveToReview.click();
  await expect(menu).toBeHidden();
  await expect(
    page
      .locator('[data-column-id="3"] [data-task-id]')
      .filter({ has: page.getByRole('button', { name: `Drag task: ${key}`, exact: true }) }),
  ).toHaveCount(1);
});

for (const theme of ['dark', 'light']) {
  test(`${theme} theme retains every sprint metric and controls fit all target widths in RTL`, async ({
    page,
  }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const width of [320, 393, 768, 1024, 1440]) {
      await test.step(`${theme}, ${width}px RTL`, async () => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/sprint-board?mode=demo&theme=${theme}&lang=fa&task=101`);
        const details = cardDetails(page, 'fa');
        await expect(details).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        const buttons = await details
          .locator('.card-details-meta-row button')
          .evaluateAll((nodes) =>
            nodes.map((node) => ({
              width: node.clientWidth,
              scroll: node.scrollWidth,
              height: node.getBoundingClientRect().height,
            })),
          );
        expect(buttons.length).toBeGreaterThan(0);
        expect(buttons.every((button) => button.height >= 24)).toBe(true);
        if (width < 768) {
          await details.getByRole('button', { name: 'بستن جزئیات کارت', exact: true }).click();
          await page.locator('.sprint-stats-toggle').click();
          const summary = page.locator('.sprint-mobile-summary');
          await expect(
            summary.getByText('امتیاز تکمیل‌شده', { exact: true }).first(),
          ).toBeVisible();
          await expect(summary.getByText('10', { exact: true })).toBeVisible();
          await expect(summary.getByText('روز ۸ از ۱۴', { exact: true })).toBeVisible();
          await expect(summary.getByText('45 / 56', { exact: true })).toHaveCount(0);
          await expect(summary.getByText('امتیاز و ظرفیت', { exact: true })).toHaveCount(0);
          await expect(summary).toContainText('25%');
          if (width === 393)
            await page.screenshot({
              path: info.outputPath(`mobile-${theme}-metrics.png`),
              fullPage: true,
              scale: 'css',
            });
        }
        if (width === 1440)
          await page.screenshot({
            path: info.outputPath(`desktop-${theme}-details.png`),
            scale: 'css',
          });
      });
    }
    expect(errors).toEqual([]);
  });
}

test('touch handles reorder cards and lists and move a card into an empty mobile list', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await openBoard(page);
  await collapseOverview(page);
  async function touchDrag(handle: Locator, target: Locator) {
    await handle.scrollIntoViewIfNeeded();
    const from = await handle.boundingBox();
    const to = await target.boundingBox();
    if (!from || !to) throw new Error('Touch targets must have geometry.');
    const x = from.x + from.width / 2;
    const y = from.y + from.height / 2;
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'true');
    for (let step = 1; step <= 10; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          {
            x: x + ((to.x + to.width / 2 - x) * step) / 10,
            y: y + ((to.y + to.height / 2 - y) * step) / 10,
          },
        ],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'false');
  }
  const originalTasks = await taskIds(page, '2');
  const nextTask = page.locator('[data-task-id="105"]');
  // Start the gesture with both cards in the viewport on shorter phone layouts.
  await nextTask.scrollIntoViewIfNeeded();
  await touchDrag(page.getByRole('button', { name: 'Drag task: KB-101', exact: true }), nextTask);
  await expect.poll(async () => (await taskIds(page, '2'))[0]).not.toBe(originalTasks[0]);
  expect((await taskIds(page, '2')).sort()).toEqual([...originalTasks].sort());
  await page.locator('.sprint-status-navigation').scrollIntoViewIfNeeded();
  await touchDrag(
    page.getByRole('button', { name: 'Drag list: To Do', exact: true }),
    page
      .getByRole('navigation', { name: 'Task statuses' })
      .getByRole('button', { name: /^In Progress/ }),
  );
  await expect(page.locator('.sprint-status-tab').first()).toHaveAttribute('data-status-id', '2');
  await addList(page, 'Touch destination');
  const statuses = page.getByRole('navigation', { name: 'Task statuses' });
  await statuses.getByRole('button', { name: /^In Progress/ }).click();
  await statuses.evaluate((node) => {
    node.scrollIntoView({ block: 'center' });
    node.scrollLeft = node.scrollWidth;
  });
  await touchDrag(
    page.getByRole('button', { name: 'Drag task: KB-105', exact: true }),
    statuses.getByRole('button', { name: /^Touch destination/ }),
  );
  await expect(
    page
      .getByRole('region', { name: 'Touch destination', exact: true })
      .locator('[data-task-id="105"]'),
  ).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Card details' })).toBeHidden();
  await expect(page.locator('.sprint-board-content')).toHaveAttribute(
    'data-overview-collapsed',
    'true',
  );
  await session.detach();
});

test('card title, assignee and deadline edits stay functional in the refined controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  await openBoardTask(page, 'Implement real-time updates');
  const panel = cardDetails(page);
  await panel.getByRole('button', { name: 'Card actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Edit title', exact: true }).click();
  await panel.getByLabel('Card title').fill('Updated task title for acceptance');
  await panel
    .locator('.card-details-title-block')
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(
    panel.getByRole('button', { name: 'Updated task title for acceptance' }),
  ).toBeVisible();
  await panel.getByRole('button', { name: 'Add member', exact: true }).click();
  const people = page.getByRole('dialog', { name: 'Select members' });
  await people.getByRole('button', { name: /Sarah Kim/ }).click({ force: true });
  await expect(people.getByRole('button', { name: /Sarah Kim/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(panel.locator('.card-members-row [title="Sarah Kim"]')).toBeVisible();
  const date = panel.getByRole('button', { name: 'Edit date', exact: true });
  await date.click();
  const picker = page.getByRole('dialog', { name: 'Choose due date', exact: true });
  await picker.getByRole('button', { name: 'Friday, October 25, 2024', exact: true }).click();
  await picker.getByLabel('Due time', { exact: true }).fill('14:30');
  await picker.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(picker).toBeHidden();
  await expect(panel.getByText(/Oct 25, 2024/)).toBeVisible();
  await closeCardDetails(panel);
  await expect(boardTask(page, 'Updated task title for acceptance')).toBeVisible();
});

test('board autoscroll remains available while dragging and cancellation preserves lists', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  await addList(page, 'Scroll destination');
  await addList(page, 'Extra scroll list A');
  await addList(page, 'Extra scroll list B');
  await addList(page, 'Far destination');
  const viewport = page.locator('.sprint-columns');
  await viewport.evaluate((node) => {
    node.scrollLeft = 0;
  });
  const before = await page
    .locator('.sprint-column-slot')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-column-id')));
  const grip = page.getByRole('button', { name: 'Drag list: To Do', exact: true });
  const start = await grip.boundingBox();
  const bounds = await viewport.boundingBox();
  if (!start || !bounds) throw new Error('Board must have geometry.');
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width + 10, start.y + start.height / 2, { steps: 4 });
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'true');
  await page.mouse.move(bounds.x + bounds.width - 5, start.y + start.height / 2, { steps: 12 });
  await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBeGreaterThan(50);
  await page.screenshot({ path: info.outputPath('dragging-column-autoscroll.png'), scale: 'css' });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'false');
  expect(
    await page
      .locator('.sprint-column-slot')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-column-id'))),
  ).toEqual(before);
});

test('card details open as a centered dialog and retain description drafts across reopen', async ({
  page,
}, info) => {
  await openBoard(page);
  const task = boardTask(page, 'Implement real-time updates');
  await openBoardTask(page, 'Implement real-time updates');
  const modal = cardDetails(page);
  await expect(modal).toBeVisible();
  const viewport = page.viewportSize();
  const bounds = await modal.locator('.card-details-panel').boundingBox();
  if (!viewport || !bounds) throw new Error('Card details must have geometry.');
  expect(Math.abs(bounds.x + bounds.width / 2 - viewport.width / 2)).toBeLessThan(24);
  await modal
    .locator('.card-details-section')
    .filter({ hasText: 'Description' })
    .getByRole('button', { name: 'Edit', exact: true })
    .click();
  await modal
    .getByRole('textbox', { name: 'Card description' })
    .fill('Keep this description draft during reopen.');
  await fillComment(modal, 'Keep this comment draft too.');
  await modal.getByRole('button', { name: 'Status', exact: true }).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(modal).toBeVisible();
  await modal.screenshot({ path: info.outputPath('centered-task-details.png'), scale: 'css' });
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await task.click();
  await expect(modal.getByRole('textbox', { name: 'Card description' })).toHaveValue(
    'Keep this description draft during reopen.',
  );
  await expect(modal.getByRole('textbox', { name: 'New comment' })).toContainText(
    'Keep this comment draft too.',
  );
  await modal
    .locator('.card-details-section')
    .filter({ hasText: 'Description' })
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(modal.locator('.card-description-frame')).toContainText(
    'Keep this description draft during reopen.',
  );
  await closeCardDetails(modal);
  await expect(modal).toBeHidden();
});
