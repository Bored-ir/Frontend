import { expect, test, type Locator, type Page } from '@playwright/test';

async function openBoard(page: Page) {
  await page.goto('/sprint-board?mode=demo&theme=dark');
  await expect(page.getByRole('heading', { name: 'Sprint 09 ACTIVE', exact: true })).toBeVisible();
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
  const first = page.getByRole('button', { name: 'Implement real-time updates', exact: true });
  const second = page.getByRole('button', {
    name: 'Refactor authentication middleware',
    exact: true,
  });
  await first.click();
  const details = page.getByRole('complementary', { name: 'Task details' });
  const description = details.locator('.sprint-task-description');
  const original = await description.locator('p').innerText();
  await description.getByRole('button', { name: 'Edit description' }).click();
  await expect(description.getByRole('textbox')).toHaveValue(original);
  await description.getByRole('textbox').fill('First task draft\nPersian: توضیحات');
  await page.screenshot({ path: info.outputPath('description-editing.png'), scale: 'css' });
  await second.click();
  await expect(description.getByRole('textbox')).toHaveCount(0);
  await description.getByRole('button', { name: 'Edit description' }).click();
  await description.getByRole('textbox').fill('Discarded');
  await description.getByRole('button', { name: 'Cancel description' }).click();
  await expect(description).not.toContainText('Discarded');
  await first.click();
  await expect(description.getByRole('textbox')).toHaveValue('First task draft\nPersian: توضیحات');
  await description.getByRole('button', { name: 'Save description' }).click();
  await expect(description.locator('p')).toHaveText('First task draft\nPersian: توضیحات');
  await expect(description.getByRole('status')).toHaveText('Description saved.');
  await page.keyboard.press('Escape');
  await first.click();
  await expect(description.locator('p')).toHaveText('First task draft\nPersian: توضیحات');
  await description.getByRole('button', { name: 'Edit description' }).click();
  await description.getByRole('textbox').fill('');
  await description.getByRole('button', { name: 'Save description' }).click();
  await expect(description).toContainText('No description added yet.');
});

test('navigation expansion reuses the full sidebar, dismisses safely and returns focus', async ({
  page,
  isMobile,
}, info) => {
  await openBoard(page);
  await page.getByRole('button', { name: 'Implement real-time updates', exact: true }).click();
  if (!isMobile) await page.locator('.sprint-navigation-close').click();
  const opener = page.locator('.sprint-navigation-toggle');
  await opener.click();
  const nav = isMobile
    ? page.getByRole('dialog', { name: 'Workspace', exact: true })
    : page.locator('.sprint-navigation-slot');
  await expect(nav.locator('.floating-sidebar')).toHaveCount(1);
  await expect(nav.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Sprints', exact: true })).toBeVisible();
  await expect(nav.getByText('Roadmap', { exact: true })).toBeVisible();
  await expect(nav.getByText('Reports', { exact: true })).toBeVisible();
  await nav.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'View profile', exact: true }).click();
  const profile = page.getByRole('dialog', { name: 'View profile', exact: true });
  await expect(profile).toContainText('Aria Chen');
  await page.keyboard.press('Escape');
  await expect(profile).toBeHidden();
  await expect(nav.getByRole('button', { name: 'Account menu' })).toBeFocused();
  await nav.screenshot({ path: info.outputPath('expanded-sidebar.png'), scale: 'css' });
  if (isMobile) {
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
  } else {
    await nav.getByRole('button', { name: 'Close navigation', exact: true }).click();
    await expect(nav.locator('.floating-sidebar')).toHaveAttribute('data-collapsed', 'true');
  }
  await expect(opener).toBeFocused();
  await expect(page.locator('.sprint-details-slot')).toHaveAttribute('data-open', 'true');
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
  expect(widths.every((width) => width === 160)).toBe(true);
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
  await expect(page.locator('.sprint-details-slot')).toHaveAttribute('data-open', 'false');
});

test('pointer list drags reorder an overflowing board', async ({ page }, info) => {
  await openOverflowingBoard(page);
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
    page
      .getByRole('complementary', { name: 'Task details' })
      .getByRole('heading', { name: 'Design onboarding flow', exact: true }),
  ).toBeVisible();
});

test('keyboard handles and menu alternatives preserve ordering and cancel a drag', async ({
  page,
  isMobile,
}) => {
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
  await page.getByRole('button', { name: `Actions for ${key}`, exact: true }).click();
  await page.getByRole('menuitem', { name: 'Move to Review', exact: true }).click();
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
        await expect(page.locator('.sprint-task-details')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        const buttons = await page.locator('.sprint-detail-metadata button').evaluateAll((nodes) =>
          nodes.map((node) => ({
            width: node.clientWidth,
            scroll: node.scrollWidth,
            padding: parseFloat(getComputedStyle(node).paddingInlineStart),
          })),
        );
        expect(
          buttons.every((button) => button.padding >= 8 && button.scroll <= button.width + 1),
        ).toBe(true);
        if (width < 768) {
          const summary = page.locator('.sprint-mobile-summary');
          await expect(
            summary.getByText('امتیاز تکمیل‌شده', { exact: true }).first(),
          ).toBeVisible();
          await expect(summary.getByText('10', { exact: true })).toBeVisible();
          await expect(summary.getByText('روز ۸ از ۱۴', { exact: true })).toBeVisible();
          await expect(summary).toContainText('45 / 56');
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
  await touchDrag(
    page.getByRole('button', { name: 'Drag task: KB-101', exact: true }),
    page.locator('[data-task-id="105"]'),
  );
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
  await expect(page.locator('.sprint-details-slot')).toHaveAttribute('data-open', 'false');
  await session.detach();
});

test('task title, assignee and deadline edits stay functional in the refined controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  await page.getByRole('button', { name: 'Implement real-time updates', exact: true }).click();
  const panel = page.getByRole('complementary', { name: 'Task details' });
  await panel.getByRole('button', { name: 'Task actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Edit title', exact: true }).click();
  await panel.getByLabel('Task title').fill('Updated task title for acceptance');
  await panel.getByRole('button', { name: 'Save title' }).click();
  await expect(
    panel.getByRole('heading', { name: 'Updated task title for acceptance' }),
  ).toBeVisible();
  const assignee = panel.locator('.sprint-detail-metadata button[aria-haspopup="dialog"]').first();
  await assignee.click();
  const people = page.getByRole('dialog', { name: 'Change assignee' });
  await people.getByRole('button', { name: /Sarah Kim/ }).click();
  await expect(assignee).toContainText('Sarah Kim');
  await expect(assignee).toBeFocused();
  const date = panel.getByRole('button', { name: 'Due date-time', exact: true });
  await date.click();
  const picker = page.getByRole('dialog', { name: 'Choose due date and time', exact: true });
  await picker.getByRole('button', { name: 'Friday, October 25, 2024', exact: true }).click();
  await picker.getByLabel('Due time', { exact: true }).fill('14:30');
  await picker.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(picker).toBeHidden();
  await expect(date).toHaveAccessibleDescription(/Oct 25, 2024.*14:30/);
  await expect(date).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Updated task title for acceptance', exact: true }),
  ).toBeVisible();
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

test('task details expand into a centered modal and retain drafts when returning to the sidebar', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page);
  await page.getByRole('button', { name: 'Implement real-time updates', exact: true }).click();
  const sidebar = page.getByRole('complementary', { name: 'Task details', exact: true });
  await sidebar.getByRole('button', { name: 'Edit description' }).click();
  await sidebar
    .getByRole('textbox', { name: 'Task description' })
    .fill('Keep this description draft during expansion.');
  await sidebar
    .getByRole('textbox', { name: 'Add a comment' })
    .fill('Keep this comment draft too.');
  await sidebar.getByRole('button', { name: 'Open task dossier' }).click();
  const modal = page.getByRole('dialog', { name: 'Task details', exact: true });
  await expect(modal).toBeVisible();
  await expect(sidebar).toHaveCount(0);
  const viewport = page.viewportSize();
  const bounds = await modal.locator('.sprint-task-dossier').boundingBox();
  if (!viewport || !bounds) throw new Error('Expanded task details must have geometry.');
  expect(Math.abs(bounds.x + bounds.width / 2 - viewport.width / 2)).toBeLessThan(2);
  expect(Math.abs(bounds.y + bounds.height / 2 - viewport.height / 2)).toBeLessThan(2);
  await expect(modal.getByRole('textbox', { name: 'Task description' })).toHaveValue(
    'Keep this description draft during expansion.',
  );
  await expect(modal.getByRole('textbox', { name: 'Add a comment' })).toHaveValue(
    'Keep this comment draft too.',
  );
  await modal.getByRole('button', { name: 'Status', exact: true }).click();
  await expect(modal.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal.getByRole('listbox')).toBeHidden();
  await expect(modal).toBeVisible();
  await modal.screenshot({ path: info.outputPath('centered-task-details.png'), scale: 'css' });
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(sidebar).toBeVisible();
  await expect(sidebar.getByRole('button', { name: 'Open task dossier' })).toBeFocused();
  await expect(sidebar.getByRole('textbox', { name: 'Task description' })).toHaveValue(
    'Keep this description draft during expansion.',
  );
  await expect(sidebar.getByRole('textbox', { name: 'Add a comment' })).toHaveValue(
    'Keep this comment draft too.',
  );
  await sidebar.getByRole('button', { name: 'Open task dossier' }).click();
  await modal.getByRole('button', { name: 'Save description' }).click();
  await expect(modal.locator('.sprint-task-description').getByRole('status')).toContainText(
    'Description saved.',
  );
  await modal
    .getByRole('button', { name: 'Close dialog overlay' })
    .click({ position: { x: 4, y: 4 } });
  await expect(modal).toBeHidden();
  await expect(sidebar.getByRole('button', { name: 'Open task dossier' })).toBeFocused();
  await expect(
    sidebar.getByText('Keep this description draft during expansion.', { exact: true }),
  ).toBeVisible();
  await sidebar.getByRole('button', { name: 'Open task dossier' }).click();
  await modal.getByRole('button', { name: 'Close expanded task details' }).click();
  await expect(modal).toBeHidden();
  await expect(sidebar.getByRole('button', { name: 'Open task dossier' })).toBeFocused();
});
