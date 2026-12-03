import { expect, test, type Page } from '@playwright/test';

async function openBoard(page: Page, theme = 'dark') {
  await page.goto(`/sprint-board?mode=demo&theme=${theme}`);
  await expect(page.locator('.sprint-columns')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

test('local prototype creates ordered lists and tasks with validation and resets on reload', async ({
  page,
  isMobile,
}, testInfo) => {
  await openBoard(page);
  const addList = page.locator('.sprint-add-list');
  await expect(addList).toHaveCSS('cursor', 'pointer');
  await addList.click();
  const list = page.getByRole('dialog', { name: 'Add list', exact: true });
  await list.getByRole('button', { name: 'Add list', exact: true }).click();
  await expect(list.getByText('Enter a list name.')).toBeVisible();
  await list.getByLabel('List name').fill('Release preparation');
  await list.getByRole('button', { name: 'Add list', exact: true }).click();
  await expect(page.locator('.sprint-column-slot')).toHaveCount(5);
  const column = page.getByRole('region', { name: 'Release preparation', exact: true });
  await expect(column).toContainText('A little room for what’s next.');
  await column.getByRole('button', { name: '+ Add task', exact: true }).click();
  const create = page.getByRole('dialog', { name: 'Create Task', exact: true });
  const status = create.getByRole('button', { name: 'Column / status' });
  await expect(status).toHaveText('Release preparation');
  await expect(status).toHaveCSS('cursor', 'pointer');
  await create.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(create.getByRole('alert')).toContainText('Enter a task title.');
  await expect(create.getByLabel('Task summary')).toBeFocused();
  await create
    .getByLabel('Task summary')
    .fill(
      'Review the release checklist and a long title without clipping or losing useful task information',
    );
  await create.getByLabel('Estimate / points').fill('-1');
  await create.getByRole('button', { name: 'Add subtask' }).click();
  await create.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(create.getByRole('alert')).toContainText('non-negative');
  await expect(create.getByRole('alert')).toContainText('each subtask');
  await create.screenshot({ path: testInfo.outputPath('create-validation.png'), scale: 'css' });
  await create.getByLabel('Estimate / points').fill('۵');
  await create.getByRole('textbox', { name: 'Subtask 1 title' }).fill('Review keyboard behavior');
  await create.getByRole('button', { name: 'Frontend', exact: true }).click();
  await create.getByLabel('Description').fill('A complete frontend-only creation flow.');
  await create.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(create).toBeHidden();
  const task = column.getByRole('button', { name: /^Review the release checklist/ });
  await expect(task).toBeVisible();
  await expect(column.locator('.sprint-task-card')).toHaveCount(1);
  await task.click();
  const details = page.getByRole('dialog', { name: 'Card details' });
  await expect(details).toContainText('A complete frontend-only creation flow.');
  await expect(details.getByRole('checkbox', { name: 'Review keyboard behavior' })).toBeVisible();
  await details.getByRole('button', { name: 'Close card details' }).click();
  await (
    isMobile ? page.locator('.sprint-mobile-create') : page.locator('.sprint-topbar-create')
  ).click();
  await expect(status).toHaveText(isMobile ? 'Release preparation' : 'To Do');
  await create.getByLabel('Task summary').fill('Task in another list');
  await status.click();
  const todo = create.getByRole('option', { name: 'To Do', exact: true });
  await expect(todo).toHaveCSS('cursor', 'pointer');
  await todo.click();
  await create.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(create).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Task in another list', exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator('.sprint-column-slot')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Task in another list', exact: true })).toHaveCount(
    0,
  );
});

test('search reveals the matching mobile status without taking focus or overriding later tab choices', async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 780 });
  await openBoard(page);
  const strip = page.getByRole('navigation', { name: 'Task statuses', exact: true });
  const inProgress = strip.getByRole('button', { name: /^In Progress/ });
  const task = page.getByRole('button', { name: 'Design onboarding flow', exact: true });
  if (isMobile) {
    await expect(inProgress).toHaveAttribute('aria-pressed', 'true');
    await expect(task).toHaveCount(0);
    await strip.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });
  }

  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox', { name: 'Search board tasks', exact: true });
  await search.fill('Design onboarding flow');
  await expect(task).toBeVisible();
  await expect(search).toBeFocused();
  await expect(page.getByRole('dialog', { name: 'Card details' })).toBeHidden();

  if (isMobile) {
    const todo = strip.getByRole('button', { name: /^To Do/ });
    await expect(todo).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => strip.evaluate((element) => element.scrollLeft)).toBe(0);
    await inProgress.click();
    await expect(inProgress).toHaveAttribute('aria-pressed', 'true');
    await expect(task).toHaveCount(0);
    await search.fill('middleware');
    await expect(inProgress).toHaveAttribute('aria-pressed', 'true');
    await search.fill('Database');
    await expect(strip.getByRole('button', { name: /^Review/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await inProgress.click();
    await search.fill('No matching task');
    await expect(inProgress).toHaveAttribute('aria-pressed', 'true');
    await search.clear();
    await expect(inProgress).toHaveAttribute('aria-pressed', 'true');
    await search.fill('Design onboarding flow');
    await expect(todo).toHaveAttribute('aria-pressed', 'true');
    await expect(task).toBeVisible();
  } else {
    await expect(strip).toBeHidden();
    await expect(page.getByRole('region', { name: 'In Progress', exact: true })).toBeVisible();
  }
});

test('card details, checklist, comments, task movement and sidebar dismissal', async ({
  page,
  isMobile,
}, testInfo) => {
  await openBoard(page);
  const first = page
    .getByRole('main')
    .getByRole('button', { name: 'Implement real-time updates', exact: true });
  await first.click();
  const panel = page.getByRole('dialog', { name: 'Card details' });
  await expect(panel).toBeVisible();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('checkbox', { name: 'Add event handling tests' }).check();
  await expect(panel.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '100% complete');
  const activity = panel.getByRole('region', { name: 'Comments and activity' });
  const comment = activity.getByRole('textbox', { name: 'New comment' });
  await comment.fill('Draft belongs to this task');
  await panel.getByRole('button', { name: 'Close card details' }).click();
  await page
    .getByRole('button', { name: 'Refactor authentication middleware', exact: true })
    .click();
  await expect(
    panel.getByRole('button', { name: 'Refactor authentication middleware', exact: true }),
  ).toBeVisible();
  await expect(comment).toBeEmpty();
  await page.keyboard.press('Escape');
  await first.click();
  await expect(comment).toHaveText('Draft belongs to this task');
  await activity.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(activity.getByText('Draft belongs to this task', { exact: true })).toBeVisible();
  await panel
    .locator('.card-details-panel')
    .screenshot({ path: testInfo.outputPath('card-details.png'), scale: 'css' });
  await panel.getByRole('button', { name: 'Status', exact: true }).click();
  await panel.getByRole('option', { name: 'Review', exact: true }).click();
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Close card details' }).click();
  await expect(panel).toHaveCount(0);
  if (isMobile)
    await page
      .getByRole('navigation', { name: 'Task statuses' })
      .getByRole('button', { name: /^Review/ })
      .click();
  await expect(
    page
      .getByRole('region', { name: 'Review', exact: true })
      .getByRole('button', { name: 'Implement real-time updates', exact: true }),
  ).toBeVisible();
  const navigation = page.locator('.sprint-navigation-slot');
  if (!isMobile)
    await page.getByRole('button', { name: 'Close navigation', exact: true }).first().click();
  if (!isMobile) {
    await expect(navigation.locator('.floating-sidebar')).toHaveAttribute('data-collapsed', 'true');
    await expect(navigation.getByRole('link', { name: 'Sprint Board', exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Open navigation', exact: true }).first().click();
  if (isMobile) {
    const drawer = page.getByRole('dialog', { name: 'Workspace', exact: true });
    await expect(drawer.locator('.floating-sidebar')).toBeVisible();
    await drawer.getByRole('button', { name: 'Close dialog', exact: true }).click();
    await expect(drawer).toBeHidden();
    await expect(navigation).toHaveAttribute('inert');
  } else {
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(navigation.locator('.floating-sidebar')).toHaveAttribute(
      'data-collapsed',
      'false',
    );
    await page.locator('.sprint-navigation-close').click();
    await expect(navigation.locator('.floating-sidebar')).toHaveAttribute('data-collapsed', 'true');
    await expect(navigation).not.toHaveAttribute('inert');
  }
});

test('both palettes, selected and hover states, narrow RTL layouts and reduced motion', async ({
  page,
  isMobile,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBoard(page, 'light');
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark')
      await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const cardToHover = page.locator('[data-task-id="101"] .sprint-task-card');
    await cardToHover.hover();
    await expect(cardToHover).toHaveCSS('transform', 'none');
    await page.mouse.move(0, 0);
    await page.screenshot({
      path: testInfo.outputPath(`${theme}-closed.png`),
      fullPage: isMobile,
      scale: 'css',
    });
    await page.getByRole('button', { name: 'Implement real-time updates', exact: true }).click();
    const card = page.locator('.sprint-task-card[data-selected="true"]');
    await expect(card).toHaveCount(1);
    await expect(page.getByRole('dialog', { name: 'Card details' })).toBeVisible();
    await expect(card).toHaveCSS('transform', 'none');
    await page.mouse.move(0, 0);
    await expect(card).toHaveAttribute('data-selected', 'true');
    await page.screenshot({
      path: testInfo.outputPath(`${theme}-open.png`),
      fullPage: isMobile,
      scale: 'css',
    });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Card details' })).toBeHidden();
  }
  for (const width of [320, 393, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
  }
  await page.setViewportSize({ width: 393, height: 852 });
  await page.getByRole('button', { name: 'تغییر زبان به فارسی' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: /اسپرینت ۰۹/ })).toBeVisible();
  await page.locator('.sprint-mobile-create').click();
  await expect(page.getByRole('dialog', { name: 'ایجاد وظیفه' })).toHaveAttribute('dir', 'rtl');
  await page
    .getByLabel('عنوان وظیفه')
    .fill('بررسی نمایش عنوان طولانی فارسی در کارت‌های برد اسپرینت و حفظ خوانایی اطلاعات');
  await page
    .getByRole('dialog', { name: 'ایجاد وظیفه' })
    .getByRole('button', { name: 'ایجاد وظیفه', exact: true })
    .click();
  await expect(page.getByRole('button', { name: /^بررسی نمایش عنوان طولانی/ })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true);
  expect(errors).toEqual([]);
});
