import { expect, test, type Page } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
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
  const cards = [
    {
      ...structuredClone(testCard),
      done_label: { id: 7, name: 'Done' },
      board_id: 42,
      board_list_id: 6,
      checklist: null as null | {
        id: number;
        title: string;
        created_at: string;
        items: Array<{
          id: number;
          content: string;
          story_point: null;
          is_completed: boolean;
          position: number;
          completed_by_user: null;
          completed_at: null;
          created_at: string;
        }>;
      },
    },
  ];
  const comments: Array<{
    id: number;
    user_id: number;
    display_name: string;
    content: string;
    created_at: string;
    updated_at: string;
  }> = [];
  const writes: Array<{ path: string; method: string; body: unknown }> = [];
  const people = [
    ...testCard.assignees,
    ...testMembers.map((member) => ({ id: member.member_id, display_name: member.display_name })),
  ];
  await page.route('**/api/boards/**', async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname,
      method = request.method();
    const body = method === 'GET' || method === 'DELETE' ? {} : request.postDataJSON();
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
    if (path.endsWith('/attachments/')) return respond([]);
    if (path.endsWith('/filters/')) return respond(testFilterOptions);
    if (path.endsWith('/status/')) return respond(testStatus);
    if (path.endsWith('/card-labels/')) return respond([{ id: 2, name: 'Engineering' }]);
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
      cards.push({ ...card, checklist: null });
      return respond({ ...card, checklists: [], attachments: [] }, 201);
    }
    const cardMatch = /\/cards\/(\d+)\/$/.exec(path);
    if (cardMatch) {
      const card = cards.find((entry) => entry.id === Number(cardMatch[1]));
      if (!card) return respond({ detail: 'Missing' }, 404);
      if (method === 'DELETE') {
        cards.splice(cards.indexOf(card), 1);
        return route.fulfill({ status: 204 });
      }
      if (method === 'PATCH') {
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
    const card = cards[0];
    if (card && path.endsWith('/checklist/')) {
      card.checklist = { id: 15, title: body.title, created_at: testTime, items: [] };
      return respond(card.checklist, 201);
    }
    if (card?.checklist && path === '/api/boards/checklists/15/' && method === 'PATCH') {
      card.checklist.title = body.title;
      return respond(card.checklist);
    }
    if (card?.checklist && path === '/api/boards/checklists/15/items/') {
      const item = {
        id: 21,
        content: body.content,
        story_point: null,
        is_completed: false,
        position: 0,
        completed_by_user: null,
        completed_at: null,
        created_at: testTime,
      };
      card.checklist.items.push(item);
      return respond(
        {
          id: item.id,
          content: item.content,
          is_completed: item.is_completed,
          position: item.position,
        },
        201,
      );
    }
    if (card?.checklist && path === '/api/boards/checklist-items/21/') {
      if (method === 'DELETE') {
        card.checklist.items = [];
        return route.fulfill({ status: 204 });
      }
      if (card.checklist.items[0]) Object.assign(card.checklist.items[0], body);
      return respond(card.checklist.items[0]);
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
    failNextUpdate: () => {
      failUpdate = true;
    },
  };
}

test('mocked login to task creation, edit failure recovery, duplication and confirmed deletion', async ({
  page,
  isMobile,
}) => {
  const state = await setup(page);
  await expect(
    page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create'),
  ).toBeEnabled();
  await page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create').click();
  let form = page.getByRole('dialog', { name: 'Create Task', exact: true });
  await form.getByLabel('Task summary').fill('Persistent task');
  await form.getByRole('button', { name: '2', exact: true }).click();
  await expect(form.getByLabel('Estimate / points')).toHaveValue('2');
  await form.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(form).toBeHidden();
  expect(state.writes.at(-1)?.body).toMatchObject({ story_point: 2 });
  expect(state.writes.filter((write) => write.method === 'POST')).toHaveLength(1);
  await page.getByRole('button', { name: 'Persistent task', exact: true }).click();
  const details = page.getByRole('dialog', { name: 'Card details', exact: true });
  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  await details.getByRole('menuitem', { name: 'Edit task', exact: true }).click();
  form = page.getByRole('dialog', { name: 'Edit task', exact: true });
  await form.getByLabel('Task summary').fill('Edited task');
  const assigneeButton = form.getByRole('button', { name: 'View assignees', exact: true });
  await assigneeButton.click();
  await form.getByRole('checkbox', { name: 'Another roster member', exact: true }).check();
  await form.getByRole('button', { name: 'Apply assignees', exact: true }).click();
  state.failNextUpdate();
  await form.getByRole('button', { name: 'Save task', exact: true }).click();
  await expect(form.getByRole('alert')).toBeVisible();
  await expect(form.getByLabel('Task summary')).toHaveValue('Edited task');
  await expect(assigneeButton).toContainText('Another roster member');
  await form.getByRole('button', { name: 'Save task', exact: true }).click();
  await expect(form).toBeHidden();
  await expect(details.getByRole('button', { name: 'Edited task', exact: true })).toBeVisible();
  expect(state.writes.at(-1)?.body).toMatchObject({ assignee_ids: [701] });
  await expect(details).toContainText('Another roster member');
  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  await details.getByRole('menuitem', { name: 'Copy', exact: true }).click();
  form = page.getByRole('dialog', { name: 'Create Task', exact: true });
  await expect(form.getByLabel('Task summary')).toHaveValue('Edited task (copy)');
  await expect(form.getByRole('button', { name: 'View assignees', exact: true })).toContainText(
    'Unassigned',
  );
  await form.getByRole('button', { name: 'Create Task', exact: true }).click();
  await expect(form).toBeHidden();
  await details.getByRole('button', { name: 'Close card details', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edited task (copy)', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edited task (copy)', exact: true }).click();
  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  const remove = details.getByRole('menuitem', { name: 'Remove', exact: true });
  await expect(remove).toBeEnabled();
  await remove.click();
  const confirm = page.getByRole('dialog', { name: 'Delete task', exact: true });
  expect(state.writes.filter((entry) => entry.method === 'DELETE')).toHaveLength(0);
  await confirm.getByRole('button', { name: 'Delete permanently' }).click();
  await expect(page.getByRole('button', { name: 'Edited task (copy)', exact: true })).toHaveCount(
    0,
  );
});

test('mocked checklist and comment writes plus server-confirmed card movement', async ({
  page,
}) => {
  const state = await setup(page);
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  const details = page.getByRole('dialog', { name: 'Card details' });
  await details.getByRole('button', { name: 'Checklist', exact: true }).click();
  const checklist = details.getByRole('region', { name: 'Checklists' });
  await checklist.getByRole('button', { name: 'Rename', exact: true }).click();
  await checklist.getByLabel('Checklist title', { exact: true }).fill('Verification');
  await checklist.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(checklist.getByRole('heading', { name: 'Verification', exact: true })).toBeVisible();
  await checklist.getByLabel('New item', { exact: true }).fill('Retry tests');
  await checklist.getByRole('button', { name: 'Add', exact: true }).click();
  await details.getByRole('checkbox', { name: 'Retry tests', exact: true }).click();
  await expect(details.getByRole('checkbox', { name: 'Retry tests', exact: true })).toBeChecked();
  await expect(details.getByRole('progressbar', { name: 'Verification' })).toHaveAttribute(
    'aria-valuetext',
    '100% complete',
  );
  const activity = details.getByRole('region', { name: 'Comments and activity' });
  await activity.getByRole('textbox', { name: 'New comment' }).fill('Verified');
  await activity.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(activity).toContainText('Verified');
  await activity.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = activity.getByRole('textbox', { name: 'Rich text editor' });
  await editor.fill('Verified again');
  await activity
    .locator('.card-activity-item')
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(details).toContainText('Verified again');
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

test('mocked card completion and details reopening never depend on the destination list', async ({
  page,
  isMobile,
}) => {
  const state = await setup(page);
  const openTask = page.getByRole('button', { name: 'Server task', exact: true });
  const completion = page.getByRole('checkbox', { name: 'Completed: Server task', exact: true });
  await openTask.click();
  const details = page.getByRole('dialog', { name: 'Card details' });
  await details.getByRole('button', { name: 'Status', exact: true }).click();
  await details.getByRole('option', { name: 'Done', exact: true }).click();
  await expect.poll(() => state.cards[0]?.board_list_id).toBe(7);
  const cardCompletion = details.getByRole('checkbox', { name: 'Complete card', exact: true });
  await expect(cardCompletion).toBeEnabled();
  await expect(cardCompletion).not.toBeChecked();
  expect(state.cards[0]?.is_completed).toBe(false);
  await details.getByRole('button', { name: 'Close card details' }).click();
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
  await expect(cardCompletion).toBeChecked();
  await expect(details.locator('.card-date-badge')).toContainText('Done');
  expect(state.cards[0]?.completed_at).toBe(testTime);
  await details.getByRole('button', { name: 'Status', exact: true }).click();
  await details.getByRole('option', { name: 'In progress', exact: true }).click();
  await expect.poll(() => state.cards[0]?.board_list_id).toBe(6);
  await expect(cardCompletion).toBeChecked();
  await cardCompletion.click();
  await expect(cardCompletion).not.toBeChecked();
  expect(state.writes.at(-1)?.body).toEqual({ is_completed: false });
  expect(state.cards[0]?.completed_at).toBeNull();

  await details.getByRole('button', { name: 'Close card details' }).click();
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
  if (isMobile) await page.getByRole('button', { name: 'Toggle search' }).click();
  await page.getByRole('searchbox').fill('No matching cards');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toHaveCount(0);
  await page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create').click();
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
  const details = page.getByRole('dialog', { name: 'Card details', exact: true });
  const current = details.locator('.card-members-row');
  await expect(current.locator('[title="Server assignee"]')).toBeVisible();
  await expect(current.locator('[title="Second assignee"]')).toBeVisible();
  const trigger = details.getByRole('button', { name: 'Add member', exact: true });
  const picker = details.getByRole('dialog', { name: 'Select members', exact: true });
  const first = picker.getByRole('button', { name: 'Server assignee', exact: true });
  const second = picker.getByRole('button', { name: 'Second assignee', exact: true });
  const replacement = picker.getByRole('button', { name: 'Unassigned member', exact: true });
  const apply = picker.getByRole('button', { name: 'Apply assignees', exact: true });
  await trigger.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(replacement).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();

  await details.getByRole('button', { name: 'Card actions', exact: true }).click();
  await details.getByRole('menuitem', { name: 'Edit title', exact: true }).click();
  await details.getByLabel('Card title').fill('Title only');
  await details.getByRole('button', { name: 'Save title', exact: true }).click();
  await expect(details.getByRole('button', { name: 'Title only', exact: true })).toBeVisible();
  expect(state.writes.at(-1)?.body).toEqual({ title: 'Title only' });
  await expect(current.locator('[title="Server assignee"]')).toBeVisible();
  await expect(current.locator('[title="Second assignee"]')).toBeVisible();

  await trigger.click();
  await first.click();
  await second.click();
  await replacement.click();
  state.failNextUpdate();
  await apply.click();
  await expect(picker.getByRole('alert')).toContainText('Permission changed');
  await expect(replacement).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await expect(current.locator('[title="Server assignee"]')).toBeVisible();
  await apply.click();
  await expect(picker).toBeHidden();
  await expect(current.locator('[title="Unassigned member"]')).toBeVisible();
  expect(state.writes.at(-1)?.body).toEqual({ assignee_ids: [700] });

  await trigger.click();
  await replacement.click();
  await apply.click();
  await expect(picker).toBeHidden();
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
  const details = page.getByRole('dialog', { name: 'Card details', exact: true });
  const current = details.locator('.card-members-row');
  await details.getByRole('button', { name: 'Add member', exact: true }).click();
  const picker = details.getByRole('dialog', { name: 'Select members', exact: true });
  await expect(picker.getByRole('status')).toHaveText('Loading board members…');
  respondToRoster();
  await expect(picker.getByRole('alert')).toContainText('Could not load board members');
  await expect(current.locator('[title="Server assignee"]')).toBeVisible();
  await expect(current.locator('[title="Second assignee"]')).toBeVisible();
  await expect(picker.getByRole('button', { name: 'Apply assignees', exact: true })).toBeDisabled();
  await page.route('**/api/boards/42/members/', (route) => route.fulfill({ json: testMembers }));
  await picker.getByRole('button', { name: 'Retry members', exact: true }).click();
  await expect(
    picker.getByRole('button', { name: 'Unassigned member', exact: true }),
  ).toBeVisible();
  await expect(
    picker.getByRole('button', { name: 'Server assignee', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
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
  if (isMobile) await page.getByRole('button', { name: 'Toggle search' }).click();
  const filteredLists = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname.endsWith('/42/lists/') && url.searchParams.get('search') === 'Server task';
  });
  await page.getByRole('searchbox').fill('Server task');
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
    state.cards[0].checklist = {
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
    };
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
  const details = page.getByRole('dialog', { name: 'Card details' });
  await expect(
    details.getByRole('checkbox', { name: 'Complete card', exact: true }),
  ).toBeDisabled();
  await expect(details.getByRole('button', { name: 'Add member', exact: true })).toHaveCount(0);
  await expect(details.getByRole('button', { name: 'Status', exact: true })).toBeDisabled();
  await expect(
    details
      .getByRole('region', { name: 'Checklists' })
      .getByRole('button', { name: 'Edit', exact: true }),
  ).toHaveCount(0);
  await details.getByRole('checkbox', { name: 'Member step', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(details.getByRole('checkbox', { name: 'Member step', exact: true })).toBeChecked();
  expect(state.writes.at(-1)?.body).toEqual({ is_completed: true });
  const activity = details.getByRole('region', { name: 'Comments and activity' });
  await activity.getByRole('textbox', { name: 'New comment' }).fill('Member feedback');
  await activity.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(details).toContainText('Member feedback');
  expect(state.writes).toHaveLength(2);
});

test('mocked roster denial keeps useful create drafts and provides a retry', async ({
  page,
  isMobile,
}) => {
  await setup(page, { empty: true, rosterFailure: true });
  await page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create').click();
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
    await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
    await page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create').click();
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
    const details = page.getByRole('dialog', { name: 'Card details' });
    const trigger = details.getByRole('button', { name: 'Edit date', exact: true });
    await trigger.click();
    const picker = details.getByRole('dialog', { name: 'Choose due date', exact: true });
    await picker.getByRole('button', { name: 'Friday, November 13, 2026', exact: true }).click();
    await picker.getByLabel('Due time', { exact: true }).fill('14:30');
    state.failNextUpdate();
    await picker.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(picker.getByRole('alert')).toContainText('Permission changed');
    await expect(picker.getByLabel('Due time', { exact: true })).toHaveValue('14:30');
    await expect(picker.getByRole('gridcell', { selected: true })).toContainText('13');
    const patch = { due_date: '2026-11-13T14:30:00+03:30' };
    expect(state.writes.at(-1)?.body).toEqual(patch);
    expect(state.cards[0]?.due_date).toBe(testTime);
    await picker.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(picker).toBeHidden();
    await expect(details.locator('.card-date-badge')).toHaveText(/Nov 13, 2026.*02:30 PM/);
    await expect(trigger).toBeFocused();
    expect(state.writes.map(({ body }) => body)).toEqual([patch, patch]);
    expect(state.cards[0]).toMatchObject({ ...patch, board_list_id: 6, is_completed: false });
    await expect(details.getByRole('button', { name: 'Status', exact: true })).toHaveText(
      'In progress',
    );
    await expect(
      details.getByRole('checkbox', { name: 'Complete card', exact: true }),
    ).not.toBeChecked();
  });

  test('Persian calendar controls remain RTL, Escape restores focus and neither opening nor cancellation writes', async ({
    page,
  }) => {
    const state = await setup(page);
    await page.getByRole('button', { name: 'تغییر زبان به فارسی', exact: true }).click();
    await page.getByRole('button', { name: 'Server task', exact: true }).click();
    const details = page.getByRole('dialog', { name: 'جزئیات کارت' });
    const trigger = details.getByRole('button', { name: 'ویرایش تاریخ', exact: true });
    await trigger.click();
    const picker = details.getByRole('dialog', { name: 'انتخاب مهلت', exact: true });
    await expect(picker.getByRole('grid')).toHaveAccessibleName(/آبان/);
    expect(await picker.evaluate((node) => getComputedStyle(node).direction)).toBe('rtl');
    await picker.getByLabel('زمان مهلت', { exact: true }).fill('15:45');
    await expect(picker.getByRole('grid')).toBeInViewport({ ratio: 1 });
    await expect(picker.getByRole('button', { name: 'ذخیره', exact: true })).toBeInViewport({
      ratio: 1,
    });
    await page.screenshot({
      path: test.info().outputPath('rtl-deadline-calendar.png'),
      scale: 'css',
    });
    await page.keyboard.press('Escape');
    await expect(picker).toBeHidden();
    await expect(details).toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(picker.getByLabel('زمان مهلت', { exact: true })).toHaveValue('00:15');
    expect(state.writes).toHaveLength(0);
  });
});
