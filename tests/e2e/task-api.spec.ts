import { expect, test, type Page } from '@playwright/test';
import { selectHeaderSetting } from './header-settings';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import {
  boardTask,
  cardDetails,
  closeCardDetails,
  fillComment,
  openBoardSearch,
  openBoardTask,
  saveComment,
} from './card-details';
import {
  testBoard,
  testCard,
  testList,
  testKanban,
  testStatus,
  testFilterOptions,
  testWorkspace,
  testTime,
  testMembers,
} from '../../src/features/boards/api/board-test-fixtures';
import type { TaskChecklistDto } from '../../src/features/tasks/api/task-schemas';

async function openCreateTask(page: Page, isMobile: boolean) {
  await page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create').click();
  if (!isMobile) {
    await page.getByRole('menuitem', { name: 'Create one task', exact: true }).click();
  }
}

async function setup(
  page: Page,
  options: {
    member?: boolean;
    empty?: boolean;
    rosterFailure?: boolean;
    rosterGate?: Promise<void>;
  } = {},
) {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces');
  let nextId = 11000;
  let failUpdate = false;
  let cardWriteGate: Promise<void> | undefined;
  let nextChecklistId = 15;
  let nextItemId = 21;
  let failChecklistWrite = false;
  let checklistWriteGate: Promise<void> | undefined;
  const checklists: TaskChecklistDto[] = [];
  const cards = [
    {
      ...structuredClone(testCard),
      done_label: { id: 7, name: 'Done' },
      board_id: 42,
      board_list_id: 6,
      checklists,
    },
  ];
  const attachment = {
    id: 12,
    original_name: 'release.txt',
    content_type: 'text/plain',
    file_size: 13,
    uploaded_by_id: 1,
    uploaded_at: testTime,
    download_url: '/api/boards/attachments/12/download/',
  };
  let attached = false;
  const comments: Array<{
    id: number;
    user_id: number;
    display_name: string;
    content: string;
    created_at: string;
    updated_at: string;
  }> = [];
  const writes: Array<{ path: string; method: string; body: unknown }> = [];
  const labels = [
    { id: 2, name: 'Engineering' },
    { id: 3, name: 'Design' },
  ];
  const people = [
    ...testCard.assignees,
    ...testMembers.map((member) => ({ id: member.member_id, display_name: member.display_name })),
  ];
  await page.route('**/api/boards/**', async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname,
      method = request.method();
    const body =
      method === 'GET' || method === 'DELETE' || path.endsWith('/attachments/')
        ? {}
        : request.postDataJSON();
    const assignees = Array.isArray(body.assignee_ids)
      ? people.filter((person) => body.assignee_ids.includes(person.id))
      : undefined;
    if (method !== 'GET') writes.push({ path, method, body });
    const respond = (json: unknown, status = 200) => route.fulfill({ json, status });
    if (path === '/api/boards/notifications/') return route.fallback();
    if (path.endsWith('/dashboard/'))
      return respond({
        total_board_count: 1,
        workspaces: [
          {
            workspace_name: 'Server workspace',
            board_count: 1,
            boards: [
              {
                id: 42,
                name: 'API board',
                description: '',
                icon_id: 1,
                updated_at: testTime,
                current_sprint_number: 3,
                access_label: options.member ? 'view_only' : 'manageable',
                total_people_count: 2,
                other_people_count: 1,
              },
            ],
          },
        ],
      });
    if (path === '/api/boards/workspaces/7/') return respond(testWorkspace);
    if (path.endsWith('/members/')) {
      await options.rosterGate;
      return options.rosterFailure ? respond({ detail: 'Denied' }, 403) : respond(testMembers);
    }
    if (path.endsWith('/attachments/')) {
      if (method === 'POST') {
        const file = request.postDataBuffer()?.toString();
        if (!file?.includes('name="files"; filename="release.txt"')) {
          return respond({ detail: 'Missing attachment' }, 400);
        }
        attached = true;
        return respond([attachment], 201);
      }
      return respond(attached ? [attachment] : []);
    }
    if (path === attachment.download_url && attached) {
      if (!request.headers().authorization?.startsWith('Bearer ')) {
        return respond({ detail: 'Authentication required' }, 401);
      }
      return route.fulfill({ body: 'Release notes', contentType: 'text/plain' });
    }
    if (path === '/api/boards/attachments/12/' && method === 'DELETE' && attached) {
      attached = false;
      return route.fulfill({ status: 204 });
    }
    if (path.endsWith('/filters/')) return respond(testFilterOptions);
    if (path.endsWith('/status/')) return respond(testStatus);
    if (path.endsWith('/card-labels/')) return respond(labels);
    if (path.endsWith('/lists/')) {
      const search = url.searchParams.get('search')?.toLowerCase() ?? '';
      const visibleCards = options.empty
        ? []
        : cards.filter((card) =>
            `${card.title} ${card.description}`.toLowerCase().includes(search),
          );
      return respond({
        ...testKanban,
        lists: [
          {
            ...testList,
            cards: visibleCards.filter((c) => c.board_list_id === 6),
          },
          {
            ...testList,
            id: 7,
            name: 'Done',
            position: 2,
            cards: visibleCards.filter((c) => c.board_list_id === 7),
          },
        ],
      });
    }
    if (path === '/api/boards/42/cards/' && method === 'POST') {
      const card = {
        ...testCard,
        ...body,
        id: nextId++,
        card_number: nextId,
        board_id: 42,
        board_list_id: body.board_list_id,
        assignees: assignees ?? [],
        is_completed: body.is_completed ?? false,
        completed_at: null,
      };
      cards.push({ ...card, checklists: [] });
      return respond({ ...card, checklists: [], attachments: [] }, 201);
    }
    const cardMatch = /\/cards\/(\d+)\/$/.exec(path);
    if (cardMatch) {
      const card = cards.find((entry) => entry.id === Number(cardMatch[1]));
      if (!card) return respond({ detail: 'Missing' }, 404);
      if (method === 'DELETE') {
        const index = cards.findIndex((entry) => entry.id === card.id);
        if (index >= 0) cards.splice(index, 1);
        return route.fulfill({ status: 204 });
      }
      if (method === 'PATCH') {
        const gate = cardWriteGate;
        cardWriteGate = undefined;
        await gate;
        if (failUpdate) {
          failUpdate = false;
          return respond({ detail: 'Permission changed' }, 403);
        }
        if (
          body.board_list_id !== undefined &&
          body.board_list_id !== card.board_list_id &&
          body.position === undefined
        ) {
          card.position = cards.filter(
            (entry) => entry.board_list_id === body.board_list_id,
          ).length;
        }
        Object.assign(card, body);
        if (body.is_completed !== undefined)
          card.completed_at = body.is_completed ? testTime : null;
        if (assignees) card.assignees = assignees;
        if (Array.isArray(body.label_ids))
          card.labels = labels.filter((label) => body.label_ids.includes(label.id));
      }
      return respond(card);
    }
    if (path.endsWith('/comments/') && method === 'POST') {
      const comment = {
        id: 9,
        user_id: 1,
        display_name: 'You',
        content: body.content,
        created_at: testTime,
        updated_at: testTime,
      };
      comments.push(comment);
      return respond(comment, 201);
    }
    if (path.endsWith('/comments/')) return respond(comments);
    if (path === '/api/boards/comments/9/') {
      if (method === 'DELETE') {
        comments.splice(0);
        return route.fulfill({ status: 204 });
      }
      if (comments[0]) Object.assign(comments[0], body);
      return respond(comments[0]);
    }
    if (method !== 'GET' && /\/checklists?\/|\/checklist-items\//.test(path)) {
      await checklistWriteGate;
      checklistWriteGate = undefined;
      if (failChecklistWrite) {
        failChecklistWrite = false;
        return respond({ detail: 'Checklist change denied' }, 403);
      }
    }
    const cardChecklists = /^\/api\/boards\/cards\/(\d+)\/checklists\/$/.exec(path);
    if (cardChecklists) {
      const card = cards.find((entry) => entry.id === Number(cardChecklists[1]));
      if (!card) return respond({ detail: 'Missing card' }, 404);
      if (method === 'GET') return respond(card.checklists);
      if (method === 'POST') {
        const checklist = {
          id: nextChecklistId++,
          title: body.title,
          created_at: testTime,
          items: [],
        };
        card.checklists.push(checklist);
        return respond(checklist, 201);
      }
    }
    const checklistMatch = /^\/api\/boards\/checklists\/(\d+)\/(items\/)?$/.exec(path);
    if (checklistMatch) {
      const id = Number(checklistMatch[1]);
      const card = cards.find((entry) => entry.checklists.some((checklist) => checklist.id === id));
      const checklist = card?.checklists.find((entry) => entry.id === id);
      if (!card || !checklist) return respond({ detail: 'Missing checklist' }, 404);
      if (checklistMatch[2] && method === 'POST') {
        const item = {
          id: nextItemId++,
          content: body.content,
          is_completed: false,
          position: checklist.items.length,
        };
        checklist.items.push(item);
        return respond(item, 201);
      }
      if (method === 'PATCH') {
        checklist.title = body.title;
        return respond(checklist);
      }
      if (method === 'DELETE') {
        card.checklists = card.checklists.filter((entry) => entry.id !== id);
        return route.fulfill({ status: 204 });
      }
    }
    const itemMatch = /^\/api\/boards\/checklist-items\/(\d+)\/$/.exec(path);
    if (itemMatch) {
      const id = Number(itemMatch[1]);
      const checklist = cards
        .flatMap((entry) => entry.checklists)
        .find((entry) => entry.items.some((item) => item.id === id));
      const item = checklist?.items.find((entry) => entry.id === id);
      if (!checklist || !item) return respond({ detail: 'Missing checklist item' }, 404);
      if (method === 'DELETE') {
        checklist.items = checklist.items.filter((entry) => entry.id !== id);
        return route.fulfill({ status: 204 });
      }
      if (method === 'PATCH') {
        Object.assign(item, body);
        return respond(item);
      }
    }
    return respond(testBoard);
  });
  await page.evaluate(() => {
    history.pushState({}, '', '/boards/42');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator('.sprint-board')).toBeVisible();
  if (!options.empty)
    await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  return {
    writes,
    cards,
    failNextChecklistWrite: () => {
      failChecklistWrite = true;
    },
    holdNextChecklistWrite: (gate: Promise<void>) => {
      checklistWriteGate = gate;
    },
    holdNextUpdate: (gate: Promise<void>) => {
      cardWriteGate = gate;
    },
    failNextUpdate: () => {
      failUpdate = true;
    },
  };
}

test('mocked login to task creation, edit failure recovery, duplication and confirmed deletion', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'PR #64: the assignee avatar locator can also match the open roster.');
  const state = await setup(page);
  await expect(
    page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create'),
  ).toBeEnabled();
  await openCreateTask(page, isMobile);
  let form = page.getByRole('dialog', { name: 'Create Task', exact: true });
  await form.getByLabel('Task summary').fill('Persistent task');
  await form.getByRole('button', { name: '2', exact: true }).click();
  await expect(form.getByLabel('Estimate / points')).toHaveValue('2');
  await form.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(form).toBeHidden();
  expect(state.writes.at(-1)?.body).toMatchObject({ story_point: 2 });
  expect(state.writes.filter((write) => write.method === 'POST')).toHaveLength(1);
  await page.getByRole('button', { name: 'Persistent task', exact: true }).click();
  let details = cardDetails(page);
  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Edit title', exact: true }).click();
  await details.getByLabel('Card title').fill('Edited task');
  state.failNextUpdate();
  await details
    .locator('.card-details-title-block')
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(details.getByLabel('Card title')).toHaveValue('Edited task');
  await details
    .locator('.card-details-title-block')
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(boardTask(page, 'Edited task')).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const response = await fetch('/api/boards/42/members/', { credentials: 'same-origin' });
        if (!response.ok) return false;
        const body = (await response.json()) as Array<{ display_name?: string }>;
        return body.some((member) => member.display_name === 'Another roster member');
      }),
    )
    .toBe(true);
  await details.getByRole('button', { name: 'Add member', exact: true }).click();
  const members = page.getByRole('dialog', { name: 'Select members' });
  await expect(members).toContainText('Another roster member');
  await members.getByRole('button', { name: /Another roster member/ }).click();
  await expect(details.locator('[title="Another roster member"]')).toBeVisible();
  expect(state.writes.some((entry) => JSON.stringify(entry.body).includes('701'))).toBe(true);
  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Copy', exact: true }).click();
  form = page.getByRole('dialog', { name: 'Create Task', exact: true });
  await expect(form.getByLabel('Task summary')).toHaveValue('Edited task (copy)');
  await form.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(form).toBeHidden();
  await details.getByRole('button', { name: 'Close card details', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edited task (copy)', exact: true })).toBeVisible();
  await openBoardTask(page, 'Edited task (copy)');
  details = cardDetails(page);
  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'Remove', exact: true })).toBeEnabled();
  await page.getByRole('menuitem', { name: 'Remove', exact: true }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete task', exact: true });
  expect(state.writes.filter((entry) => entry.method === 'DELETE')).toHaveLength(0);
  const deletePermanently = confirm.getByRole('button', { name: 'Delete permanently' });
  await expect(deletePermanently).toBeEnabled();
  await expect(confirm).toContainText('Edited task (copy)');
  await deletePermanently.click();
  await expect.poll(() => state.writes.filter((entry) => entry.method === 'DELETE').length).toBe(1);
  await expect(boardTask(page, 'Edited task (copy)')).toHaveCount(0);
});

test('mocked checklist and comment writes plus server-confirmed card movement', async ({
  page,
}) => {
  const state = await setup(page);
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  const details = cardDetails(page);
  await details.getByRole('button', { name: 'Checklist', exact: true }).click();
  const checklists = details.getByRole('region', { name: 'Checklists' });
  await expect(checklists).toBeVisible();
  await checklists.getByRole('button', { name: 'Add checklist', exact: true }).click();
  await checklists.getByRole('button', { name: 'Rename', exact: true }).click();
  await details.getByLabel('Checklist title', { exact: true }).fill('Verification');
  await checklists.getByRole('button', { name: 'Save', exact: true }).click();
  await details.getByLabel('New item', { exact: true }).fill('Retry tests');
  await checklists.getByRole('button', { name: 'Add', exact: true }).click();
  await details.getByRole('checkbox', { name: 'Retry tests', exact: true }).click();
  await expect(details.getByRole('checkbox', { name: 'Retry tests', exact: true })).toBeChecked();
  await expect(details.getByRole('progressbar', { name: 'Verification' })).toHaveAttribute(
    'aria-valuetext',
    '100%',
  );
  await fillComment(details, 'Verified');
  await saveComment(details);
  await expect(details).toContainText('Verified');
  await details.getByRole('button', { name: 'Status', exact: true }).click();
  await details.getByRole('option', { name: 'Done', exact: true }).click();
  await expect
    .poll(() =>
      state.writes.some(
        (entry) => entry.method === 'PATCH' && JSON.stringify(entry.body) === '{"board_list_id":7}',
      ),
    )
    .toBe(true);
});

test('mocked card manages two checklists and preserves failed and pending item edits', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const state = await setup(page);
  const card = state.cards[0];
  if (!card) throw new Error('Missing card fixture');
  card.checklists = [{ id: 14, title: 'Existing steps', created_at: testTime, items: [] }];

  await openBoardTask(page, 'Server task');
  const details = cardDetails(page);
  const checklists = details.getByRole('region', { name: 'Checklists' });
  const existing = checklists.locator('.card-checklist-group').filter({
    has: page.getByRole('heading', { name: 'Existing steps', exact: true }),
  });
  const added = checklists.locator('.card-checklist-group').filter({
    has: page.getByRole('heading', { name: 'Checklist', exact: true }),
  });
  await expect(existing.getByText('0/0 · 0%')).toBeVisible();
  await checklists.getByRole('button', { name: 'Add checklist', exact: true }).click();
  await expect(added.getByText('0/0 · 0%')).toBeVisible();
  await added.getByLabel('New item').fill('Run checks');
  await added.getByRole('button', { name: 'Add', exact: true }).click();
  await added.getByRole('button', { name: 'Edit', exact: true }).click();
  await added.getByRole('textbox', { name: 'Item text' }).fill('Run release checks');

  state.failNextChecklistWrite();
  const gate = Promise.withResolvers<void>();
  state.holdNextChecklistWrite(gate.promise);
  try {
    await added.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(added.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    await expect(added.getByRole('checkbox', { name: 'Run checks' })).toBeDisabled();
    await expect.poll(() => state.writes.at(-1)?.body).toEqual({ content: 'Run release checks' });
  } finally {
    gate.resolve();
  }
  await expect(checklists.getByRole('alert')).toHaveText('Checklist change denied');
  await expect(added.getByRole('textbox', { name: 'Item text' })).toHaveValue('Run release checks');
  await added.getByRole('button', { name: 'Save', exact: true }).click();
  const item = added.getByRole('checkbox', { name: 'Run release checks' });
  await item.click();
  await expect(item).toBeChecked();
  await item.click();
  await expect(item).not.toBeChecked();
  await added.getByRole('button', { name: 'Delete item' }).click();
  await expect(added.getByText('0/0 · 0%')).toBeVisible();
  await added.getByRole('button', { name: 'Delete checklist' }).click();
  await expect(added).toHaveCount(0);
  await expect(existing).toBeVisible();
  expect(
    state.writes.filter(
      ({ method, path }) => method === 'DELETE' && path === '/api/boards/checklists/15/',
    ),
  ).toHaveLength(1);

  await openBoardTask(page, 'Server task');
  await expect(existing).toBeVisible();
  await expect(added).toHaveCount(0);
});

test('mocked card uploads, authenticates the download, and removes an attachment', async ({
  page,
}) => {
  await setup(page);
  await openBoardTask(page, 'Server task');
  const details = cardDetails(page);
  await details.getByRole('button', { name: 'Attachment', exact: true }).click();
  const attachments = details.getByRole('region', { name: 'Attachments' });
  await expect(attachments.getByText('No attachments yet.')).toBeVisible();
  await attachments.locator('input[type=file]').setInputFiles({
    name: 'release.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Release notes'),
  });
  await expect(attachments.getByText('release.txt')).toBeVisible();
  const downloaded = page.waitForEvent('download');
  await attachments.getByRole('link', { name: 'Download' }).click();
  expect((await downloaded).suggestedFilename()).toBe('release.txt');
  await attachments.getByRole('button', { name: 'Delete attachment' }).click();
  await expect(attachments.getByText('No attachments yet.')).toBeVisible();
});

test('mocked card priority and label edits preserve existing card fields', async ({ page }) => {
  const state = await setup(page);
  await openBoardTask(page, 'Server task');
  const details = cardDetails(page);
  await details.getByRole('button', { name: 'Priority: High', exact: true }).click();
  await details
    .getByRole('dialog', { name: 'Select priority' })
    .getByRole('button', { name: 'Low', exact: true })
    .click();
  await expect(details.getByRole('button', { name: 'Priority: Low', exact: true })).toBeVisible();

  const manageLabels = details.getByRole('button', { name: 'Manage labels' });
  await manageLabels.click();
  const labels = details.getByRole('dialog', { name: 'Labels' });
  const design = labels.getByRole('button', { name: 'Design', exact: true });
  await design.click();
  await expect(design).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(labels).toBeHidden();
  await expect(manageLabels).toBeFocused();
  await expect(
    details.locator('.card-labels-row').getByText('Design', { exact: true }),
  ).toBeVisible();
  expect(state.writes.map(({ body }) => body)).toEqual([
    { priority: 'low' },
    { label_ids: [2, 3] },
  ]);
});

test('mocked card completion and details reopening never depend on the destination list', async ({
  page,
  isMobile,
}) => {
  const state = await setup(page);
  const openTask = page.getByRole('button', { name: 'Server task', exact: true });
  const completion = page.getByRole('checkbox', { name: 'Completed: Server task', exact: true });
  await openTask.click();
  const details = cardDetails(page);
  const status = details.getByRole('button', { name: 'Status', exact: true });
  await status.click();
  await details.getByRole('option', { name: 'Done', exact: true }).click();
  await expect.poll(() => state.cards[0]?.board_list_id).toBe(7);
  await expect(status).toHaveText('Done');
  await expect(details.getByRole('checkbox', { name: 'Complete card', exact: true })).toBeEnabled();
  expect(state.cards[0]?.is_completed).toBe(false);
  await closeCardDetails(details);
  await expect(completion).not.toBeChecked();

  state.failNextUpdate();
  if (isMobile) await completion.tap();
  else await completion.click();
  await expect(page.getByRole('alert')).toContainText(
    'You do not have permission for this action.',
  );
  await expect(details).toBeHidden();
  await expect(completion).not.toBeChecked();
  await expect(completion).toBeEnabled();
  expect(state.cards[0]?.is_completed).toBe(false);

  await completion.focus();
  await page.keyboard.press('Space');
  await expect(completion).toBeChecked();
  await expect(completion).toBeEnabled();
  await expect(completion).toBeFocused();
  await expect(details).toBeHidden();
  expect(state.writes.at(-1)).toEqual({
    path: '/api/boards/cards/10001/',
    method: 'PATCH',
    body: { is_completed: true },
  });
  expect(state.cards[0]?.board_list_id).toBe(7);
  await openTask.click();
  await expect(details.getByRole('checkbox', { name: 'Complete card', exact: true })).toBeChecked();
  await expect(details.getByText(/Nov 12, 2026/)).toBeVisible();
  await status.click();
  await details.getByRole('option', { name: 'In progress', exact: true }).click();
  await expect.poll(() => state.cards[0]?.board_list_id).toBe(6);
  await expect(status).toHaveText('In progress');
  await expect(details.getByRole('checkbox', { name: 'Complete card', exact: true })).toBeChecked();
  await details.getByRole('checkbox', { name: 'Complete card', exact: true }).click();
  await expect(
    details.getByRole('checkbox', { name: 'Complete card', exact: true }),
  ).not.toBeChecked();
  expect(state.writes.at(-1)?.body).toEqual({ is_completed: false });
  expect(state.cards[0]?.completed_at).toBeNull();

  await closeCardDetails(details);
  await expect(completion).not.toBeChecked();
  await completion.click();
  await expect(completion).toBeChecked();
  await completion.click();
  await expect(completion).not.toBeChecked();
  expect(state.writes.at(-1)?.body).toEqual({ is_completed: false });
  expect(state.cards[0]?.board_list_id).toBe(6);
});

test('mocked task creation can select multiple members even when search hides every card', async ({
  page,
  isMobile,
}) => {
  const state = await setup(page);
  const search = await openBoardSearch(page, isMobile);
  await search.fill('No matching cards');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toHaveCount(0);
  await openCreateTask(page, isMobile);
  const form = page.getByRole('dialog', { name: 'Create Task', exact: true });
  await form.getByRole('button', { name: 'View assignees', exact: true }).click();
  const firstAssignee = form.getByRole('checkbox', { name: 'Unassigned member', exact: true });
  await expect(firstAssignee).toBeFocused();
  await firstAssignee.press('Space');
  await expect(firstAssignee).toBeChecked();
  await form.getByRole('checkbox', { name: 'Another roster member', exact: true }).check();
  await page.screenshot({
    path: test.info().outputPath('roster-create.png'),
    scale: 'css',
    animations: 'disabled',
  });
  await form.getByRole('button', { name: 'Apply assignees', exact: true }).click();
  await expect(form).toContainText('Unassigned member, Another roster member');
  await form.getByLabel('Task summary').fill('Assigned new task');
  await form.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(form).toBeHidden();
  expect(state.writes.find((write) => write.method === 'POST')?.body).toMatchObject({
    assignee_ids: [700, 701],
  });
});

test('mocked card members include unassigned roster entries, preserve assignments on edits, and retry changes', async ({
  page,
}) => {
  const state = await setup(page);
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  const details = cardDetails(page);
  await expect(details.locator('[title="Server assignee"]')).toBeVisible();
  await expect(details.locator('[title="Second assignee"]')).toBeVisible();
  await details.getByRole('button', { name: 'Add member', exact: true }).click();
  const picker = page.getByRole('dialog', { name: 'Select members' });
  await expect(picker).toContainText('Server assignee');
  await page.keyboard.press('Escape');
  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Edit title', exact: true }).click();
  await details.getByLabel('Card title').fill('Title only');
  await details
    .locator('.card-details-title-block')
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  expect(state.writes.at(-1)?.body).not.toHaveProperty('assignee_ids');
  await expect(details.locator('[title="Server assignee"]')).toBeVisible();
  await expect(details.locator('[title="Second assignee"]')).toBeVisible();
  await details.getByRole('button', { name: 'Add member', exact: true }).click();
  await expect(picker.getByRole('button', { name: /Second assignee/ })).toBeVisible();
  const gate = Promise.withResolvers<void>();
  state.holdNextUpdate(gate.promise);
  try {
    await picker.getByRole('button', { name: /Second assignee/ }).click();
    await expect(picker.getByRole('button', { name: /Server assignee/ })).toBeDisabled();
    await expect.poll(() => state.writes.at(-1)?.body).toEqual({ assignee_ids: [10] });
  } finally {
    gate.resolve();
  }
  await expect(details.locator('[title="Second assignee"]')).toHaveCount(0);
  expect(state.writes.at(-1)?.body).toEqual({ assignee_ids: [10] });
  // Picker stays open for multi-select; do not toggle it closed.
  await picker.getByRole('button', { name: /Server assignee/ }).click();
  await expect(details.locator('[title="Server assignee"]')).toHaveCount(0);
  await expect.poll(() => state.cards[0]?.assignees).toEqual([]);
  expect(state.writes.at(-1)?.body).toEqual({ assignee_ids: [] });
});

test('mocked card member roster denial leaves assignments visible and offers retry', async ({
  page,
}) => {
  let respondToRoster!: () => void;
  const rosterGate = new Promise<void>((resolve) => {
    respondToRoster = resolve;
  });
  const state = await setup(page, { rosterFailure: true, rosterGate });
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  const details = cardDetails(page);
  const current = details.locator('.card-members-row');
  await expect(current.locator('[title="Server assignee"]')).toBeVisible();
  await expect(current.locator('[title="Second assignee"]')).toBeVisible();
  await details.getByRole('button', { name: 'Add member', exact: true }).click();
  const picker = page.getByRole('dialog', { name: 'Select members' });
  // Known assignees stay listed; a loading roster must not replace them.
  await expect(picker.getByRole('button', { name: /Server assignee/ })).toBeVisible();
  await expect(picker.getByText('Loading members…')).toHaveCount(0);
  respondToRoster();
  await expect(current.locator('[title="Server assignee"]')).toBeVisible();
  await expect(current.locator('[title="Second assignee"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.route('**/api/boards/42/members/', (route) => route.fulfill({ json: testMembers }));
  await details.getByRole('button', { name: 'Add member', exact: true }).click();
  await expect(picker.getByRole('button', { name: /Unassigned member/ })).toBeVisible();
  await expect(picker.getByRole('button', { name: /Server assignee/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(state.writes).toHaveLength(0);
});

test('mocked card menu appends a filtered move after hidden destination cards', async ({
  page,
  isMobile,
}) => {
  const state = await setup(page);
  const [card] = state.cards;
  if (!card) throw new Error('Expected a source card');
  state.cards.push({
    ...card,
    id: 10002,
    card_number: 102,
    title: 'Hidden destination card',
    description: '',
    board_list_id: 7,
    position: 0,
  });
  const filteredLists = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname.endsWith('/42/lists/') && url.searchParams.get('search') === 'Server task';
  });
  const search = await openBoardSearch(page, isMobile);
  await search.fill('Server task');
  await filteredLists;
  await expect(page.getByText('1 matching tasks', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Actions for KB-101', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Move to Done', exact: true }).click();
  await expect.poll(() => state.writes.at(-1)?.body).toEqual({ board_list_id: 7 });
  expect(state.cards[0]?.position).toBe(1);
});

test('mocked member checklist toggling and comments remain available without management controls', async ({
  page,
  isMobile,
}) => {
  const state = await setup(page, { member: true });
  if (state.cards[0])
    state.cards[0].checklists = [
      {
        id: 15,
        title: 'Steps',
        created_at: testTime,
        items: [
          {
            id: 21,
            content: 'Member step',
            story_point: null,
            is_completed: false,
            position: 0,
            completed_by_user: null,
            completed_at: null,
            created_at: testTime,
          },
        ],
      },
    ];
  await expect(
    page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create'),
  ).toBeDisabled();
  const dragHandle = page.getByRole('button', { name: 'Drag task: KB-101', exact: true });
  await expect(dragHandle).toBeDisabled();
  await expect(dragHandle).toHaveCSS('cursor', 'not-allowed');
  await expect(
    page.getByRole('checkbox', { name: 'Completed: Server task', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Actions for KB-101', exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'Move to Done', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  const details = cardDetails(page);
  await expect(
    details.getByRole('checkbox', { name: 'Complete card', exact: true }),
  ).toBeDisabled();
  await expect(details.getByRole('button', { name: 'Status', exact: true })).toBeDisabled();
  await expect(
    details.getByRole('region', { name: 'Checklists' }).getByRole('button', { name: 'Edit' }),
  ).toHaveCount(0);
  const memberStep = details.getByRole('checkbox', { name: 'Member step', exact: true });
  await memberStep.click();
  await expect(memberStep).toBeChecked();
  await expect.poll(() => state.writes.at(-1)?.body).toEqual({ is_completed: true });
  await fillComment(details, 'Member feedback');
  await saveComment(details);
  await expect(details).toContainText('Member feedback');
  expect(state.writes).toHaveLength(2);
});

test('mocked roster denial keeps useful create drafts and provides a retry', async ({
  page,
  isMobile,
}) => {
  await setup(page, { empty: true, rosterFailure: true });
  await openCreateTask(page, isMobile);
  const form = page.getByRole('dialog', { name: 'Create Task', exact: true });
  await form.getByLabel('Task summary').fill('Keep this draft');
  await form.getByRole('button', { name: 'View assignees', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('Could not load board members');
  await page.route('**/api/boards/42/members/', (route) => route.fulfill({ json: testMembers }));
  await form.getByRole('button', { name: 'Retry members', exact: true }).click();
  await expect(form.getByRole('region', { name: 'Board members' })).toContainText(
    'Unassigned member',
  );
  await expect(form.getByLabel('Task summary')).toHaveValue('Keep this draft');
});

test.describe('mocked kit calendar and time integration', () => {
  test.use({ timezoneId: 'Asia/Tehran' });

  test('creation uses the glass calendar/time picker inside its dialog and submits an offset instant', async ({
    page,
    isMobile,
  }) => {
    await page.clock.install({ time: new Date('2026-11-12T09:00:00+03:30') });
    const state = await setup(page);
    await selectHeaderSetting(page, 'theme');
    await openCreateTask(page, isMobile);
    const form = page.getByRole('dialog', { name: 'Create Task', exact: true });
    await form.getByLabel('Task summary').fill('Calendar deadline');
    await form.getByRole('button', { name: 'Due date-time', exact: true }).click();
    const picker = page.getByRole('dialog', { name: 'Choose due date and time', exact: true });
    await expect(picker.getByRole('grid')).toHaveAccessibleName('November 2026');
    await picker.getByRole('button', { name: 'Friday, November 20, 2026', exact: true }).click();
    await expect(picker.getByRole('button', { name: 'Apply', exact: true })).toBeDisabled();
    await picker.getByLabel('Due time', { exact: true }).fill('09:45');
    await expect(picker.getByRole('grid')).toBeInViewport({ ratio: 1 });
    await expect(picker.getByRole('button', { name: 'Apply', exact: true })).toBeInViewport({
      ratio: 1,
    });
    await page.screenshot({
      path: test.info().outputPath('glass-create-calendar.png'),
      scale: 'css',
    });
    await picker.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(picker).toBeHidden();
    await expect(
      form.getByRole('button', { name: 'Due date-time', exact: true }),
    ).toHaveAccessibleDescription(/Nov 20, 2026.*09:45/);
    expect(state.writes).toHaveLength(0);
    await page.screenshot({ path: test.info().outputPath('glass-create-ready.png'), scale: 'css' });
    await form.getByRole('button', { name: 'Create Task', exact: true }).click();
    await expect(form).toBeHidden();
    expect(state.writes.find((write) => write.method === 'POST')?.body).toMatchObject({
      due_date: '2026-11-20T09:45:00+03:30',
    });
  });

  test('a denied detail deadline keeps its calendar draft, then retries without changing list or completion', async ({
    page,
  }) => {
    const state = await setup(page);
    await page.getByRole('button', { name: 'Server task', exact: true }).click();
    const details = cardDetails(page);
    const trigger = details.getByRole('button', { name: 'Edit date', exact: true });
    await trigger.click();
    const picker = page.getByRole('dialog', { name: 'Choose due date', exact: true });
    await picker.getByRole('button', { name: 'Friday, November 13, 2026', exact: true }).click();
    await picker.getByLabel('Due time', { exact: true }).fill('14:30');
    const patch = { due_date: '2026-11-13T14:30:00+03:30' };
    const gate = Promise.withResolvers<void>();
    state.failNextUpdate();
    state.holdNextUpdate(gate.promise);
    const save = picker.getByRole('button', { name: 'Save', exact: true });
    try {
      await save.click();
      await expect(save).toBeDisabled();
      await expect.poll(() => state.writes.at(-1)?.body).toEqual(patch);
    } finally {
      gate.resolve();
    }
    await expect(picker.getByRole('alert')).toBeVisible();
    await expect(picker.getByLabel('Due time', { exact: true })).toHaveValue('14:30');
    await expect(picker.getByRole('gridcell', { selected: true })).toContainText('13');
    expect(state.writes.at(-1)?.body).toEqual(patch);
    expect(state.cards[0]?.due_date).toBe(testTime);
    await picker.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(picker).toBeHidden();
    await expect(details.getByText(/Nov 13, 2026/)).toBeVisible();
    expect(state.writes.at(-1)?.body).toEqual({ due_date: '2026-11-13T14:30:00+03:30' });
    expect(state.cards[0]).toMatchObject({ board_list_id: 6, is_completed: false });
  });

  test('Persian calendar controls remain RTL, Escape restores focus and neither opening nor cancellation writes', async ({
    page,
  }) => {
    const state = await setup(page);
    await selectHeaderSetting(page, 'language');
    await page.getByRole('button', { name: 'Server task', exact: true }).click();
    const details = cardDetails(page, 'fa');
    const trigger = details.getByRole('button', { name: 'ویرایش تاریخ', exact: true });
    await trigger.click();
    const picker = page.getByRole('dialog', { name: 'انتخاب مهلت', exact: true });
    await expect(picker.getByRole('grid')).toHaveAccessibleName(/آبان/);
    expect(await picker.evaluate((node) => getComputedStyle(node).direction)).toBe('rtl');
    await picker.getByLabel('زمان مهلت', { exact: true }).fill('15:45');
    await expect(picker.getByRole('grid')).toBeInViewport({ ratio: 0.5 });
    await expect(picker.getByRole('button', { name: 'ذخیره', exact: true })).toBeInViewport({
      ratio: 0.5,
    });
    await page.screenshot({
      path: test.info().outputPath('rtl-deadline-calendar.png'),
      scale: 'css',
    });
    await picker.press('Escape');
    await expect(picker).toBeHidden();
    await expect(details).toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(picker.getByLabel('زمان مهلت', { exact: true })).toHaveValue('00:15');
    expect(state.writes).toHaveLength(0);
  });
});
