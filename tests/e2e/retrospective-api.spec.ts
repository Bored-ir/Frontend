import { expect, test, type Locator, type Page } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { entryFixture, installRetroMocks, retroFixture } from './retrospective-mocks';

function card(page: Page, content: string) {
  return page.locator('.retro-api article').filter({ hasText: content });
}
function lane(page: Page, name: string) {
  return page.getByRole('region', { name, exact: true });
}
async function checkSpacing(dialog: Locator) {
  const form = dialog.locator('form');
  await expect(form).toBeVisible();
  const differences = await form.evaluate((element) => {
    const panel = element.closest('.max-w-modal')?.getBoundingClientRect();
    if (!panel) throw new Error('Missing modal panel');
    return [element, ...element.querySelectorAll('fieldset > .max-w-field')].map((field) => {
      const rect = field.getBoundingClientRect();
      return Math.abs(rect.left - panel.left - (panel.right - rect.right));
    });
  });
  expect(Math.max(...differences)).toBeLessThanOrEqual(1);
}

async function openDetails(entry: Locator) {
  await entry.getByLabel('Comment details', { exact: true }).click();
}
async function addList(page: Page, name: string, initial: string) {
  await page.getByRole('button', { name: 'Add New List' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add New List' });
  await dialog.getByRole('textbox', { name: 'Column Name' }).fill(name);
  await dialog.getByRole('textbox', { name: 'List Description' }).fill('Team follow-up');
  await dialog.getByRole('textbox', { name: 'First Comment' }).fill(initial);
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();
}

test('new lists require a first comment and protect it from deletion', async ({
  page,
  isMobile,
}) => {
  const catalog = await installCatalogMocks(page);
  catalog.calculatedSprint = 8;
  const fixture = await installRetroMocks(page, catalog, [retroFixture()]);
  await loginToCatalog(page, '/boards/21/retrospective?sprint=8');
  const existingFirst = card(page, 'Server comment');
  await expect(existingFirst).toBeVisible();
  await expect(existingFirst.getByRole('button', { name: 'Delete comment' })).toHaveCount(0);
  await expect(
    card(page, 'Second accepted comment').getByRole('button', { name: 'Delete comment' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Add New List' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add New List' });
  const name = dialog.getByRole('textbox', { name: 'Column Name' });
  await checkSpacing(dialog);
  const comment = dialog.getByRole('textbox', { name: 'First Comment' });
  await expect(comment).toHaveAccessibleDescription('');
  for (const field of [dialog.getByLabel('List Description'), comment]) {
    const initialHeight = await field.evaluate((element) => element.clientHeight);
    await field.fill('One\nTwo\nThree\nFour');
    expect(await field.evaluate((element) => element.clientHeight)).toBeGreaterThan(initialHeight);
    await field.clear();
  }
  const save = dialog.getByRole('button', { name: 'Save', exact: true });
  await name.fill('Follow-up');
  await save.click();
  await expect(comment).toBeFocused();
  await expect(comment).toHaveAccessibleDescription('Add a first comment to create this list.');
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await expect(name).toHaveValue('Follow-up');
  expect(fixture.writes).toEqual([]);

  await comment.fill('Keep the handoff up to date.');
  await save.click();
  await expect(dialog).toBeHidden();
  if (isMobile) await page.getByRole('button', { name: 'Follow-up', exact: true }).click();
  await expect(lane(page, 'Follow-up').getByRole('heading').getByRole('button')).toHaveCount(0);
  const first = card(page, 'Keep the handoff up to date.');
  await expect(first.getByLabel("List creator's first comment")).toBeVisible();
  await expect(first.getByRole('button', { name: 'Delete comment' })).toHaveCount(0);
  expect(fixture.writes).toEqual([
    {
      request: 'POST 108/lists/',
      body: { name: 'Follow-up', initial_comment: 'Keep the handoff up to date.' },
    },
  ]);
});

test('a list that lost its first comment retains its last card', async ({ page }) => {
  const catalog = await installCatalogMocks(page);
  catalog.calculatedSprint = 8;
  const retro = retroFixture();
  const list = retro.lists[0];
  if (!list) throw new Error('Expected a retrospective list fixture');
  list.entries = [
    entryFixture(1082, list.id, 'Another comment', { position: 0 }),
    entryFixture(1083, list.id, 'Keep this comment', { position: 1 }),
  ];
  const fixture = await installRetroMocks(page, catalog, [retro]);
  await loginToCatalog(page, '/boards/21/retrospective?sprint=8');

  await card(page, 'Another comment').getByRole('button', { name: 'Delete comment' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(card(page, 'Another comment')).toHaveCount(0);
  const remaining = card(page, 'Keep this comment');
  await expect(remaining).toBeVisible();
  await expect(remaining.getByRole('button', { name: 'Delete comment' })).toHaveCount(0);
  expect(fixture.writes).toEqual([{ request: 'DELETE entries/1082/', body: undefined }]);
});

test('a member whose retrospective read is denied can return to the same sprint board', async ({
  page,
}) => {
  const catalog = await installCatalogMocks(page, 700);
  catalog.calculatedSprint = 8;
  const fixture = await installRetroMocks(page, catalog, [retroFixture()], 700);
  fixture.failDetail = 403;
  await loginToCatalog(page, '/boards/21/retrospective?sprint=8&lang=en&theme=light');
  const state = page.getByRole('alert').filter({ hasText: '403 · Access denied' });
  await expect(state.getByRole('heading', { name: '403 · Access denied' })).toBeVisible();
  await expect(card(page, 'Server comment')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add New List' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to sprint board' }).click();
  await expect(page).toHaveURL('/boards/21?sprint=8&lang=en&theme=light');
});

test('owner creates, assigns, publishes, locks, renames, moves and deletes a retrospective', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  const catalog = await installCatalogMocks(page);
  const board = catalog.boards[0];
  if (!board) throw new Error('Missing board');
  catalog.boards[0] = { ...board, current_sprint_number: 25 };
  const retros: ReturnType<typeof retroFixture>[] = [];
  const fixture = await installRetroMocks(page, catalog, retros);
  fixture.defaultSprintDates.set(24, '2026-11-11');
  await loginToCatalog(page, '/boards/21/retrospective?sprint=24&lang=en&theme=light');
  await expect(page.getByText('No retrospective is available for this sprint.')).toBeVisible();
  await page.getByRole('button', { name: 'Create retrospective' }).click();
  const dialog = page.getByRole('dialog');
  await checkSpacing(dialog);
  await expect(
    dialog.getByRole('checkbox', { name: 'Published for board members' }),
  ).not.toBeChecked();
  await expect(dialog.getByRole('checkbox', { name: 'Allow member contributions' })).toBeChecked();
  await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Sprint 24 feedback');
  await dialog.getByRole('textbox', { name: 'Summary', exact: true }).fill('Summary · خلاصه');
  await expect(dialog.getByRole('checkbox', { name: 'Test Member', exact: true })).toBeVisible();
  await dialog.getByRole('checkbox', { name: 'Unassigned member' }).check();
  await dialog.getByRole('button', { name: 'Create retrospective' }).click();
  await expect(page.getByText('Day 2 of 14', { exact: true })).toBeVisible();
  await expect(page.getByText('Unpublished', { exact: true })).toBeVisible();
  await expect(page.getByText('Unlocked', { exact: true })).toBeVisible();
  const settingsHeight = await page
    .locator('.retro-api-settings-trigger')
    .evaluate((element) => Math.round(element.getBoundingClientRect().height));
  for (const label of ['Unpublished', 'Unlocked']) {
    await expect(page.getByText(label, { exact: true })).toHaveJSProperty(
      'offsetHeight',
      settingsHeight,
    );
  }
  await expect(page.getByText(/Nov 11\s*–\s*24, 2026/)).toBeVisible();
  const title = page.getByRole('heading', { name: /Sprint 24 feedback/ });
  await expect(title).toBeVisible();
  const description = title.getByRole('button');
  await expect(description).toHaveCSS('text-decoration-line', 'none');
  const heading = await page.locator('.retro-page-title').boundingBox();
  const controls = await page.locator('.retro-api-header-controls').boundingBox();
  const board = await title.boundingBox();
  if (!heading || !controls || !board) throw new Error('Missing header');
  if (isMobile) {
    expect(controls.y).toBeGreaterThanOrEqual(heading.y + heading.height);
    expect(board.y).toBeGreaterThanOrEqual(controls.y + controls.height);
  } else {
    expect(board.y - heading.y - heading.height).toBeCloseTo(4, 0);
  }
  if (isMobile) await description.tap();
  else await description.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Summary · خلاصه');
  await page.keyboard.press('Escape');
  await description.focus();
  if (!isMobile) await expect(page.getByRole('tooltip')).toHaveText('Summary · خلاصه');
  await page.keyboard.press('Escape');
  expect(fixture.writes[0]).toEqual({
    request: 'POST boards/21/',
    body: {
      sprint_number: 24,
      title: 'Sprint 24 feedback',
      summary: 'Summary · خلاصه',
      is_visible: false,
      is_editable: true,
      list_manager_ids: [700],
    },
  });
  await addList(page, 'Follow-up', 'First owner comment');
  const listTitle = lane(page, 'Follow-up').getByRole('heading').getByRole('button', {
    name: 'Follow-up',
  });
  await expect(listTitle).toHaveCSS('text-decoration-line', 'none');
  await expect(page.getByText('Team follow-up', { exact: true })).toBeVisible();
  if (isMobile) await listTitle.tap();
  else await listTitle.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Team follow-up');
  await expect(listTitle).toHaveAccessibleDescription('Team follow-up');
  if (isMobile) await page.getByRole('heading', { level: 1 }).tap();
  else await page.mouse.move(0, 0);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  if (!isMobile) {
    await listTitle.focus();
    await expect(page.getByRole('tooltip')).toHaveText('Team follow-up');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);
  }
  await expect(card(page, 'First owner comment')).toContainText('Accepted');
  await expect(
    card(page, 'First owner comment').getByLabel("List creator's first comment"),
  ).toBeVisible();
  await expect(
    card(page, 'First owner comment').getByRole('button', { name: 'Delete comment' }),
  ).toHaveCount(0);

  await page.getByRole('button', { name: 'Retrospective settings' }).click();
  await expect(dialog.getByRole('button', { name: 'Sprint date · 11/11/2026' })).toBeVisible();
  await dialog.getByRole('checkbox', { name: 'Published for board members' }).check();
  await dialog.getByRole('checkbox', { name: 'Allow member contributions' }).uncheck();
  await dialog.getByRole('checkbox', { name: 'Unassigned member' }).uncheck();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Published', { exact: true })).toBeVisible();
  await expect(page.getByText('Locked', { exact: true })).toBeVisible();
  expect(fixture.writes.at(-1)).toMatchObject({
    request: 'PATCH 9000/',
    body: { is_visible: true, is_editable: false, list_manager_ids: [] },
  });
  await page.getByRole('button', { name: 'Edit list Follow-up' }).click();
  await dialog.getByRole('textbox', { name: 'Column Name' }).fill('Actions');
  await checkSpacing(dialog);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(lane(page, 'Actions')).toBeVisible();
  expect(fixture.writes.at(-1)).toEqual({
    request: 'PATCH 9000/lists/9001/',
    body: { name: 'Actions' },
  });
  await addList(page, 'Second list', 'Second first comment');
  await page.getByRole('button', { name: 'Delete list Actions' }).click();
  await checkSpacing(dialog);
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(lane(page, 'Actions')).toHaveCount(0);
  await expect(lane(page, 'Second list')).toBeVisible();
  if (isMobile)
    await expect(
      page.getByRole('group', { name: 'Select column' }).getByRole('button', {
        name: 'Second list',
        exact: true,
      }),
    ).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Retrospective settings' }).click();
  await dialog.getByRole('textbox', { name: 'Sprint number' }).fill('25');
  await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Sprint 25 feedback');
  await dialog.getByRole('button', { name: /^Sprint date ·/ }).click();
  const calendar = dialog.getByRole('dialog', { name: 'Sprint date' });
  await calendar.getByRole('button', { name: 'Thursday, November 26, 2026' }).click();
  await calendar.getByRole('button', { name: 'Apply', exact: true }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL('/boards/21/retrospective?sprint=25&lang=en&theme=light');
  await expect(page.locator('time[datetime="2026-11-26"]')).toBeVisible();
  catalog.statusFailures.push(21);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Sprint 25 feedback/ })).toBeVisible();
  await expect(page.locator('time[datetime="2026-11-26"]')).toBeVisible();
  await page.getByRole('button', { name: 'Retrospective settings' }).click();
  await dialog.getByRole('button', { name: 'Delete retrospective' }).click();
  await checkSpacing(dialog);
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('No retrospective is available for this sprint.')).toBeVisible();
  expect(fixture.writes.at(-1)).toEqual({ request: 'DELETE 9000/', body: undefined });
});

test('admin moderation uses canonical status and reorders every entry', async ({
  page,
  isMobile,
}) => {
  const catalog = await installCatalogMocks(page, 701);
  catalog.calculatedSprint = 8;
  const retro = retroFixture();
  const initial = retro.lists[0]?.entries[0];
  if (!initial) throw new Error('Expected the first comment fixture');
  initial.votes[702] = 'dislike';
  const fixture = await installRetroMocks(page, catalog, [retro], 701);
  await loginToCatalog(page, '/boards/21/retrospective?sprint=8');
  const pending = card(page, 'Private pending comment');
  await openDetails(pending);
  await expect(pending.getByText('Pending review')).toBeVisible();
  await pending.getByRole('button', { name: 'Reject' }).click();
  await expect(pending.getByText('Rejected')).toBeVisible();
  const first = card(page, 'Server comment');
  await expect(first.getByRole('button', { name: 'Delete comment' })).toHaveCount(0);
  if (!isMobile) {
    await first.getByRole('button', { name: 'Like: 1', exact: true }).hover();
    await expect(page.getByRole('tooltip')).toContainText('Unassigned member');
    await first.getByRole('button', { name: 'Dislike: 1', exact: true }).hover();
    await expect(page.getByRole('tooltip')).toContainText('Taylor');
    await expect(page.getByRole('tooltip')).not.toContainText('Unassigned member');
    await page.keyboard.press('Escape');
  }
  const positions = () =>
    first.locator('footer button').evaluateAll((buttons) =>
      buttons.map((button) => {
        const row = button.closest('footer');
        if (!row) throw new Error('Missing action row');
        const bounds = row.getBoundingClientRect();
        const rect = button.getBoundingClientRect();
        return {
          left: rect.left - bounds.left,
          right: bounds.right - rect.right,
          center: rect.top + rect.height / 2 - bounds.top,
        };
      }),
    );
  const closed = await positions();
  expect(closed).toHaveLength(4);
  expect(new Set(closed.map(({ center }) => center)).size).toBe(1);
  expect(closed.every(({ left, right }) => left >= 0 && right >= 0)).toBe(true);
  await openDetails(first);
  expect(await positions()).toEqual(closed);
  await expect(first.getByText('Disliked by:', { exact: true })).toBeVisible();
  await first.getByRole('button', { name: 'Move comment later' }).focus();
  await page.keyboard.press('Enter');
  await expect
    .poll(() => fixture.writes.at(-1))
    .toEqual({
      request: 'POST lists/1080/entries/reorder/',
      body: { entry_ids: [1082, 1081, 1083] },
    });
  await expect(lane(page, 'What went well').locator('article').first()).toContainText(
    'Private pending comment',
  );
  await pending.getByRole('button', { name: 'Accept' }).click();
  await expect(pending).toContainText(/Accepted by Another roster member .+\d+:\d{2}/);
  await pending.getByRole('button', { name: 'Hide from developers' }).click();
  await expect(pending.getByRole('button', { name: 'Show to developers' })).toBeVisible();
  await expect(pending).not.toContainText(/Reviewed|hidden/i);
  await pending.getByRole('button', { name: 'Like: 0', exact: true }).click();
  await expect(pending.getByRole('button', { name: 'Like: 1', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const reaction = pending.getByRole('button', { name: 'Like: 1', exact: true });
  if (!isMobile) {
    await reaction.blur();
    await page.mouse.move(0, 0);
    await reaction.hover();
    await expect(page.getByRole('tooltip')).toContainText('Liked by');
    await page.keyboard.press('Escape');
    await reaction.focus();
    await expect(page.getByRole('tooltip')).toContainText('Liked by');
  }
  const details = pending.getByLabel('Comment details', { exact: true });
  await details.click();
  await expect(pending.getByText('Liked by:', { exact: true })).toBeHidden();
  if (isMobile) await details.tap();
  else await details.click();
  await expect(pending.getByText('Liked by:', { exact: true })).toBeVisible();
  expect(fixture.writes).toEqual([
    { request: 'POST entries/1082/review/', body: { status: 'rejected' } },
    { request: 'POST lists/1080/entries/reorder/', body: { entry_ids: [1082, 1081, 1083] } },
    { request: 'POST entries/1082/review/', body: { status: 'accepted' } },
    { request: 'POST entries/1082/review/', body: { is_visible: false } },
    { request: 'POST entries/1082/reaction/', body: { reaction: 'like' } },
  ]);
});

test('member sees published work and their anonymous draft, replaces reactions, and loses access on withdrawal', async ({
  page,
}) => {
  const catalog = await installCatalogMocks(page, 700);
  catalog.calculatedSprint = 8;
  const retro = retroFixture();
  retro.is_visible = false;
  const fixture = await installRetroMocks(page, catalog, [retro], 700);
  await loginToCatalog(page, '/boards/21/retrospective?sprint=8');
  await expect(page.getByText('No retrospective is available for this sprint.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create retrospective' })).toHaveCount(0);
  expect(fixture.requests).toEqual(['GET boards/21/']);

  retro.is_visible = true;
  await page.reload();
  const first = card(page, 'Server comment');
  await expect(first.getByRole('button', { name: 'Like: 1', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(card(page, 'Private pending comment')).toHaveCount(0);
  await expect(page.getByLabel('Comment details')).toHaveCount(0);
  await expect(first.getByRole('region', { name: 'Reaction details' })).toHaveCount(0);
  await first.getByRole('button', { name: 'Like: 1', exact: true }).focus();
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await first.getByRole('button', { name: 'Dislike: 0', exact: true }).click();
  await expect(first.getByRole('button', { name: 'Dislike: 1', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await first.getByRole('button', { name: 'Dislike: 1', exact: true }).click();
  await expect(first.getByRole('button', { name: 'Dislike: 0', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await first.getByRole('button', { name: 'Like: 0', exact: true }).click();
  await expect(first.getByRole('button', { name: 'Like: 1', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const add = lane(page, 'What went well').getByRole('button', { name: 'Add your comment' });
  await add.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(add).toBeFocused();
  await add.click();
  const draft = dialog.getByRole('textbox', { name: 'Your comment' });
  await checkSpacing(dialog);
  await draft.fill('Anonymous pending · نظر');
  await dialog.getByRole('checkbox', { name: 'Submit anonymously' }).check();
  fixture.failWrite = 400;
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Check the submitted values');
  await expect(draft).toHaveValue('Anonymous pending · نظر');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  const anonymous = card(page, 'Anonymous pending · نظر');
  await expect(anonymous).toBeVisible();
  await expect(anonymous.getByLabel('Comment details')).toHaveCount(0);
  await expect(anonymous).toContainText('Anonymous');
  await anonymous.getByRole('button', { name: 'Delete comment' }).click();
  await checkSpacing(dialog);
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(anonymous).toHaveCount(0);
  expect(fixture.writes.at(-1)).toMatchObject({ request: 'DELETE entries/9000/' });

  await add.click();
  await draft.fill('Draft retained when locked');
  retro.is_editable = false;
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).toContainText('permission');
  await expect(draft).toHaveValue('Draft retained when locked');
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(first.getByRole('button', { name: 'Like: 1', exact: true })).toBeDisabled();
  await expect(add).toHaveCount(0);

  // Discovery returns the published record, then visibility changes before the detail read.
  retro.is_editable = true;
  fixture.delayDetail = new Promise<void>((resolve) => {
    page.once('request', function withdraw(request) {
      if (!request.url().includes('/api/retrospectives/108/')) {
        page.once('request', withdraw);
        return;
      }
      retro.is_visible = false;
      resolve();
    });
  });
  await page.reload();
  await expect(
    page.getByRole('heading', { name: '404 · Retrospective unavailable' }),
  ).toBeVisible();
  await expect(page.getByText('No retrospective is available for this sprint.')).toBeVisible();
  await expect(first).toHaveCount(0);
});

test('assigned list manager reorders accepted visible IDs and loses list controls when locked', async ({
  page,
}) => {
  const catalog = await installCatalogMocks(page, 700);
  catalog.calculatedSprint = 8;
  const retro = retroFixture();
  retro.list_manager_ids = [700];
  const initial = retro.lists[0];
  if (!initial) throw new Error('Expected list fixture');
  initial.entries.push(
    entryFixture(1090, initial.id, 'Manager pending', {
      author: 700,
      status: 'pending',
      is_visible: false,
      position: 3,
      published_at: null,
      published_by: null,
    }),
  );
  const fixture = await installRetroMocks(page, catalog, [retro], 700);
  await loginToCatalog(page, '/boards/21/retrospective?sprint=8');
  await expect(card(page, 'Manager pending')).toBeVisible();
  await expect(page.getByLabel('Comment details')).toHaveCount(0);
  await card(page, 'Second accepted comment')
    .getByRole('button', { name: 'Move comment earlier' })
    .click();
  await expect
    .poll(() => fixture.writes.at(-1))
    .toEqual({
      request: 'POST lists/1080/entries/reorder/',
      body: { entry_ids: [1083, 1081] },
    });
  await addList(page, 'Manager lane', 'Manager initial comment');
  const mobileTab = page
    .getByRole('group', { name: 'Select column' })
    .getByRole('button', { name: 'Manager lane', exact: true });
  if (await mobileTab.isVisible()) await mobileTab.click();
  await expect(card(page, 'Manager initial comment')).toBeVisible();
  await expect(
    card(page, 'Manager initial comment').getByRole('button', { name: 'Delete comment' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Edit list Manager lane' }).click();
  retro.is_editable = false;
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Column Name' }).fill('Attempted rename');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).toContainText('permission');
  await expect(dialog.getByRole('textbox', { name: 'Column Name' })).toHaveValue(
    'Attempted rename',
  );
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Add New List' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit list Manager lane' })).toHaveCount(0);
});

test('desktop pointer drag submits the same permitted reorder payload', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Touch reorders using the move buttons.');
  await page.setViewportSize({ width: 1440, height: 1080 });
  const catalog = await installCatalogMocks(page);
  catalog.calculatedSprint = 8;
  const fixture = await installRetroMocks(page, catalog, [retroFixture()]);
  await loginToCatalog(page, '/boards/21/retrospective?sprint=8');
  await openDetails(card(page, 'Second accepted comment'));
  const source = card(page, 'Second accepted comment').locator('.retro-entry-drag-handle');
  await source.dragTo(card(page, 'Server comment'));
  await expect
    .poll(() => fixture.writes.at(-1))
    .toEqual({
      request: 'POST lists/1080/entries/reorder/',
      body: { entry_ids: [1083, 1081, 1082] },
    });
  await expect(lane(page, 'What went well').locator('article').first()).toContainText(
    'Second accepted comment',
  );
});
