import { expect, test, type Page } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { cardDetails, closeCardDetails, openBoardSearch } from './card-details';
import {
  testBoard,
  testMembers,
  testWorkspace,
  testCard,
  testFilterOptions,
  testKanban,
  testList,
  testStatus,
  mockBoardListUpdate,
} from '../../src/features/boards/api/board-test-fixtures';

async function navigateToBoard(page: Page, path: string) {
  // Keep the authenticated memory session while changing the application route.
  await page.evaluate((to) => {
    history.pushState({}, '', to);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

function holdResponse() {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { pending, release };
}

type MockOptions = {
  failCreate?: boolean;
  failDelete?: boolean;
  rejectReorder?: boolean;
  allowRefresh?: boolean;
  status?: number;
  viewOnly?: boolean;
  empty?: boolean;
  description?: string;
  sprintStatus?: Partial<typeof testStatus>;
  cards?: typeof testList.cards;
  positions?: number[];
  accountId?: number;
  rosterUnavailable?: boolean;
};
async function mockBoard(page: Page, options: MockOptions = {}) {
  const board = { ...testBoard, description: options.description ?? testBoard.description };
  const positions = options.empty ? [] : (options.positions ?? [1, 2]);
  let lists = positions.map((position, index) => ({
    ...testList,
    id: testList.id + index,
    name: [testList.name, 'Done', 'Review'][index] ?? `List ${index + 1}`,
    position,
    cards: index === 0 ? structuredClone(options.cards ?? testList.cards) : [],
  }));
  const requests: Array<{ method: string; path: string; body: unknown }> = [];
  let failCreate = options.failCreate ?? false;
  let failDelete = options.failDelete ?? false;
  const accountId = options.accountId ?? (options.viewOnly ? 700 : board.owner);
  await installCatalogMocks(page, accountId);
  await loginToCatalog(page, '/workspaces');
  if (!options.allowRefresh)
    await page.route('**/api/accounts/refresh/', (route) =>
      route.fulfill({ status: 401, json: {} }),
    );
  await page.route('**/api/boards/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    if (url.pathname === '/api/boards/notifications/') {
      await route.fallback();
      return;
    }
    requests.push({ method, path: url.pathname + url.search, body: request.postDataJSON() });
    if (options.status) {
      await route.fulfill({ status: options.status, json: { detail: 'Denied' } });
      return;
    }
    if (url.pathname === '/api/boards/workspaces/7/') {
      await route.fulfill({ json: testWorkspace });
      return;
    }
    if (url.pathname === '/api/boards/dashboard/') {
      await route.fulfill({
        json: {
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
                  updated_at: testBoard.updated_at,
                  current_sprint_number: 3,
                  access_label: options.viewOnly ? 'view_only' : 'manageable',
                  total_people_count: 2,
                  other_people_count: 1,
                },
              ],
            },
          ],
        },
      });
      return;
    }
    if (url.pathname === '/api/boards/card-labels/' || url.pathname.endsWith('/card-labels/')) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.pathname === '/api/boards/cards/10001/') {
      await route.fulfill({
        json: { ...testCard, board_id: 42, board_list_id: 6, checklist: null },
      });
      return;
    }
    if (url.pathname === '/api/boards/cards/10001/checklists/') {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.pathname.endsWith('/members/')) {
      await route.fulfill(
        options.rosterUnavailable
          ? { status: 403, json: { detail: 'Roster unavailable' } }
          : { json: testMembers },
      );
      return;
    }
    if (url.pathname.endsWith('/comments/') || url.pathname.endsWith('/attachments/')) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.pathname.endsWith('/attachments/')) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.pathname === '/api/boards/') {
      await route.fulfill({ json: [testBoard] });
      return;
    }
    if (url.pathname.endsWith('/filters/')) {
      await route.fulfill({ json: testFilterOptions });
      return;
    }
    if (url.pathname.endsWith('/status/')) {
      await route.fulfill({ json: { ...testStatus, ...options.sprintStatus } });
      return;
    }
    if (url.pathname.endsWith('/lists/')) {
      if (method === 'POST') {
        if (failCreate) {
          failCreate = false;
          await route.fulfill({ status: 400, json: { name: ['Try again'] } });
          return;
        }
        const created = {
          ...testList,
          id: 8,
          name: request.postDataJSON().name,
          position: 0,
          cards: [],
        };
        lists.push(created);
        await route.fulfill({ status: 201, json: created });
        return;
      }
      let filtered = [...lists].sort((a, b) => a.position - b.position || a.id - b.id);
      if (url.searchParams.has('search'))
        filtered = filtered.map((list) => ({
          ...list,
          cards: list.cards.filter((c) =>
            c.title.toLowerCase().includes((url.searchParams.get('search') ?? '').toLowerCase()),
          ),
        }));
      if (url.searchParams.has('priority'))
        filtered = filtered.map((list) => ({
          ...list,
          cards: list.cards.filter((c) => c.priority === url.searchParams.get('priority')),
        }));
      if (url.searchParams.has('label'))
        filtered = filtered.map((list) => ({
          ...list,
          cards: list.cards.filter((card) =>
            card.labels.some((label) => label.name === url.searchParams.get('label')),
          ),
        }));
      if (url.searchParams.has('story_point'))
        filtered = filtered.map((list) => ({
          ...list,
          cards: list.cards.filter(
            (card) => card.story_point === Number(url.searchParams.get('story_point')),
          ),
        }));
      await route.fulfill({ json: { ...testKanban, lists: filtered } });
      return;
    }
    const match = /^\/api\/boards\/42\/lists\/(\d+)\/$/.exec(url.pathname);
    if (match) {
      const id = Number(match[1]);
      if (method === 'DELETE') {
        if (failDelete) {
          failDelete = false;
          await route.fulfill({ status: 403, json: { detail: 'Delete denied' } });
          return;
        }
        lists = lists.filter((l) => l.id !== id);
        await route.fulfill({ status: 204 });
        return;
      }
      if (method !== 'PATCH' && method !== 'PUT') {
        await route.fulfill({ status: 405, json: { detail: 'Method not allowed.' } });
        return;
      }
      const result = mockBoardListUpdate(lists, id, request.postDataJSON());
      if (options.rejectReorder && result.status === 200 && 'position' in request.postDataJSON()) {
        await route.fulfill({ status: 403, json: { detail: 'Permission changed.' } });
        return;
      }
      if (result.status === 200) lists = result.lists;
      await route.fulfill({ status: result.status, json: result.json });
      return;
    }
    await route.fulfill({ json: board });
  });
  return requests;
}

test('mocked navigation centers the localized loading page until the board lists arrive', async ({
  page,
}) => {
  await mockBoard(page);
  const lists = holdResponse();
  await page.route('**/api/boards/42/lists/', async (route) => {
    await lists.pending;
    await route.fallback();
  });
  const requestedLists = page.waitForRequest('**/api/boards/42/lists/');
  await navigateToBoard(page, '/boards/42?lang=fa&theme=dark');
  await requestedLists;
  const status = page.getByRole('status').filter({ hasText: 'در حال بارگذاری برد…' });
  await expect(status).toBeVisible();
  await expect(status).toHaveCSS('font-size', '20px');
  const loadingPage = page.getByRole('main');
  await expect(loadingPage).toHaveAttribute('dir', 'rtl');
  await expect(loadingPage).toHaveAttribute('data-theme', 'dark');
  await expect(loadingPage.locator('.glass-showcase-backdrop')).toHaveCSS(
    'background-image',
    /gradient/,
  );
  const centerOffset = await status.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return Math.abs(rect.y + rect.height / 2 - window.innerHeight / 2);
  });
  expect(centerOffset).toBeLessThan(2);
  lists.release();
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await expect(status).toHaveCount(0);
});

test('mocked API reads show server metadata, priorities, summaries, assignee and honest unavailable controls', async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 780 });
  const requests = await mockBoard(page, {
    viewOnly: true,
    sprintStatus: {
      capacity: {
        ...testStatus.capacity,
        capacity: 20,
        remaining_capacity: 10,
        percentage: 50,
      },
    },
  });
  await navigateToBoard(page, '/sprint-board?board=42');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await expect(page.locator('.sprint-board-content')).not.toContainText('API mode');
  const header = page.locator('.sprint-board-heading');
  if (isMobile) await page.getByRole('button', { name: 'Sprint details' }).click();
  await expect(header.getByText(testBoard.description, { exact: true })).toHaveCount(0);
  await expect(header.getByText('13 days remaining', { exact: true })).toBeVisible();
  await expect(page.locator('.sprint-task-card')).toContainText('KB-101');
  await expect(page.locator('.sprint-task-card')).toContainText('High');
  const summary = page.getByRole('region', { name: 'Sprint statistics' });
  await expect(summary).toContainText('20%');
  await expect(summary.getByText('Server', { exact: true })).toHaveCount(0);
  const timelineFill = summary.getByRole('progressbar', { name: 'Timeline', exact: true });
  const timelineGradient = await timelineFill
    .locator('div')
    .evaluate((fill) => getComputedStyle(fill).backgroundImage);
  expect(timelineGradient).toMatch(/^linear-gradient/);
  await expect(page.getByText('Capacity', { exact: true })).toHaveCount(0);
  await expect(page.getByText('10 / 20', { exact: true })).toHaveCount(0);
  await expect(summary.getByRole('progressbar')).toHaveCount(3);
  await expect(
    page.getByRole('progressbar', { name: 'Capacity', exact: true, includeHidden: true }),
  ).toHaveCount(0);
  for (const name of ['Sprint progress', 'Board progress']) {
    await expect(summary.getByRole('progressbar', { name, exact: true }).locator('div')).toHaveCSS(
      'background-image',
      timelineGradient,
    );
  }
  await expect(page.locator('.sprint-board')).not.toContainText('Aria Chen');
  if (!isMobile) {
    await expect(
      page.locator('.sprint-topbar').getByRole('button', {
        name: 'Select sprint · API board · Sprint 3 · Current sprint',
        exact: true,
      }),
    ).toBeVisible();
  }
  await expect(
    page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create'),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Actions for KB-101', exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'Move to Done', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  const details = cardDetails(page);
  await expect(details.locator('[title="Server assignee"]')).toBeVisible();
  await expect(details.locator('[title="Second assignee"]')).toBeVisible();
  await expect(page.locator('.sprint-task-card')).toContainText('1/2');
  await expect(details.getByRole('button', { name: 'Status', exact: true })).toBeDisabled();
  await expect(details.getByText(/Nov 12, 2026/)).toBeVisible();
  await expect(details.getByLabel('New comment')).toBeVisible();
  expect(requests.every((r) => r.method === 'GET')).toBe(true);
});
test('mocked Information shows selected sprint timing and description', async ({ page }) => {
  await mockBoard(page, { viewOnly: true });
  await navigateToBoard(page, '/boards/42/info?sprint=3&lang=en');
  const header = page.locator('#sprint-workspace');
  await expect(header.getByText(testBoard.description, { exact: true })).toBeVisible();
  await expect(header.locator('.sprint-calendar-range')).toHaveText(/Nov 11.*24, 2026/);
  await expect(header.locator('time')).toHaveText('Nov 11, 2026, 8:45 PM');
  await expect(header.locator('time')).toHaveAttribute(
    'datetime',
    testStatus.sprint_start_at ?? '',
  );
  await expect(header.getByText('1 day elapsed', { exact: true })).toBeVisible();
});
test('mocked API search, filters and clearing refetch the board and retain card access', async ({
  page,
  isMobile,
}) => {
  const requests = await mockBoard(page);
  await navigateToBoard(page, '/sprint-board?board=42');
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  await expect(cardDetails(page)).toBeVisible();
  // Keep selection; search chrome sits above the non-modal card overlay.
  const search = await openBoardSearch(page, isMobile);
  await search.fill('missing');
  await expect(page.locator('.sprint-task-card')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(cardDetails(page)).toContainText('KB-10001');
  await closeCardDetails(cardDetails(page));
  const header = page.locator('.sprint-board-heading');
  const labelFilter = header.getByRole('button', { name: 'Label', exact: true });
  await expect(labelFilter).toBeEnabled();
  await labelFilter.click();
  await expect(page.getByRole('menuitemradio', { name: 'Engineering', exact: true })).toBeVisible();
  await page.getByRole('menuitemradio', { name: 'Engineering', exact: true }).click();
  await expect(labelFilter).toHaveAttribute('data-active', 'true');
  await labelFilter.click();
  await expect(
    page.getByRole('menuitemradio', { name: 'Engineering', checked: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(labelFilter).toBeFocused();
  const pointsFilter = header.getByRole('button', { name: 'Story points', exact: true });
  await pointsFilter.click();
  await page.getByRole('menuitemradio', { name: '0', exact: true }).click();
  await expect(pointsFilter).toHaveAttribute('data-active', 'true');
  await expect
    .poll(() =>
      requests.some(
        (r) => r.path.includes('label=Engineering') && r.path.includes('story_point=0'),
      ),
    )
    .toBe(true);
  expect(requests.some((r) => r.path.includes('search=missing'))).toBe(true);
});

test('mocked My Work uses the assigned-card API and combines with sprint and priority', async ({
  page,
  isMobile,
}) => {
  const assignees = [...testCard.assignees, { id: 1, display_name: 'Current account' }];
  const mine = { ...testCard, title: 'My high priority task', assignees };
  const mineLow = {
    ...mine,
    id: 10002,
    card_number: 102,
    title: 'My low priority task',
    priority: 'low' as const,
  };
  const other = { ...testCard, id: 10003, card_number: 103, title: 'Someone else’s task' };
  const older = { ...mine, id: 10004, card_number: 104, title: 'My older task', sprint_number: 2 };
  await mockBoard(page, { viewOnly: true, cards: [mine, mineLow, other, older] });

  const assignedResponse = holdResponse();
  let assignmentRequests = 0;
  await page.route('**/api/boards/42/cards/?*', async (route) => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get('assigned_to_me')).toBe('true');
    expect(route.request().method()).toBe('GET');
    assignmentRequests++;
    if (assignmentRequests === 1) {
      await assignedResponse.pending;
      await route.fulfill({ status: 403, json: { detail: 'Denied' } });
      return;
    }
    await route.fulfill({
      json: [mine, mineLow, older].map((card) => ({ ...card, board_id: 42 })),
    });
  });

  await navigateToBoard(page, '/boards/42?sprint=3');
  const heading = page.locator('.sprint-board-heading');
  const taskScope = page.getByRole('radiogroup', { name: 'Task scope' });
  const activeCycle = taskScope.getByRole('radio', { name: 'Active Cycle', exact: true });
  const myWork = taskScope.getByRole('radio', { name: 'My Work', exact: true });
  const mineHighButton = page.getByRole('button', { name: mine.title, exact: true });
  const mineLowButton = page.getByRole('button', { name: mineLow.title, exact: true });
  const otherButton = page.getByRole('button', { name: other.title, exact: true });
  await expect(otherButton).toBeVisible();
  expect(assignmentRequests).toBe(0);
  await expect(activeCycle).toBeChecked();
  if (isMobile) await myWork.tap();
  else await activeCycle.press('ArrowRight');
  await expect(myWork).toBeChecked();
  await expect(activeCycle).not.toBeChecked();
  await expect(page.getByText('Loading your tasks…', { exact: true })).toBeVisible();
  await expect(otherButton).toHaveCount(0);
  assignedResponse.release();
  const error = page
    .getByRole('alert')
    .filter({ hasText: 'Your assigned tasks could not be loaded.' });
  await expect(error).toBeVisible();
  await error.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(mineHighButton).toBeVisible();
  await expect(mineLowButton).toBeVisible();
  await expect(otherButton).toHaveCount(0);
  await expect(page.getByRole('button', { name: older.title, exact: true })).toHaveCount(0);

  await heading.getByRole('button', { name: 'Filter', exact: true }).click();
  await page.getByRole('menuitemradio', { name: 'High', exact: true }).click();
  await expect(mineHighButton).toBeVisible();
  await expect(mineLowButton).toHaveCount(0);
  await expect(otherButton).toHaveCount(0);
  expect(assignmentRequests).toBe(2);

  await activeCycle.click();
  await expect(activeCycle).toBeChecked();
  await expect(otherButton).toBeVisible();
  await expect(mineLowButton).toHaveCount(0);
  await myWork.click();
  await expect(myWork).toBeChecked();
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(activeCycle).toBeChecked();
  await expect(otherButton).toBeVisible();
  await expect(mineLowButton).toBeVisible();
});

for (const [sprintStatus, remaining] of [
  [{ remaining_days: 1 }, '1 day remaining'],
  [{ remaining_days: 0 }, '0 days remaining'],
  [{ remaining_days: 0, is_sprint_overdue: true }, 'Overdue'],
  [{ sprint_start_at: null }, null],
] as const) {
  test(`mocked API header timeline shows ${remaining ?? 'no date or count'} with an empty description`, async ({
    page,
    isMobile,
  }) => {
    await mockBoard(page, { description: '  ', sprintStatus });
    await navigateToBoard(page, '/sprint-board?board=42');
    const header = page.locator('.sprint-board-heading');
    await expect(header.getByRole('heading', { level: 1 })).toBeVisible();
    if (isMobile) await page.getByRole('button', { name: 'Sprint details' }).click();
    await expect(header.locator('time')).toHaveCount(0);
    if (remaining) {
      await expect(header.getByText(remaining, { exact: true })).toBeVisible();
    } else {
      await expect(page.getByRole('region', { name: 'Sprint statistics' })).toBeVisible();
      await expect(header.getByText(/days? remaining|Overdue/)).toHaveCount(0);
    }
  });
}
test('mocked API list create preserves failed draft, then rename, reorder and confirmed cascading delete', async ({
  page,
  isMobile,
}) => {
  const requests = await mockBoard(page, { failCreate: true, failDelete: true });
  await navigateToBoard(page, '/sprint-board?board=42');
  await page.locator('.sprint-add-list').click();
  const dialog = page.getByRole('dialog', { name: 'Add list', exact: true });
  await dialog.getByLabel('List name').fill('Release');
  await dialog.getByRole('button', { name: 'Add list', exact: true }).click();
  await expect(dialog.getByLabel('List name')).toHaveValue('Release');
  await expect(dialog).toContainText('Could not save');
  await expect(dialog).toContainText('Try again');
  await dialog.getByRole('button', { name: 'Add list', exact: true }).click();
  await expect(dialog).toBeHidden();
  const activate = async (name: string) => {
    if (isMobile)
      await page
        .getByRole('navigation', { name: 'Task statuses' })
        .getByRole('button', { name: new RegExp(`^${name}`) })
        .click();
  };
  await activate('Release');
  await page.getByRole('button', { name: 'Release actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Rename list', exact: true }).click();
  const rename = page.getByRole('dialog', { name: 'Rename list', exact: true });
  await rename.getByLabel('List name').fill('Release ready');
  await rename.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(rename).toBeHidden();
  await page.getByRole('button', { name: 'Release ready actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Move list later', exact: true }).click();
  await expect(page.locator('.sprint-column-title')).toHaveText([
    'In progress',
    'Release ready',
    'Done',
  ]);
  expect(requests.filter(({ method }) => method === 'PATCH')).toEqual([
    { method: 'PATCH', path: '/api/boards/42/lists/8/', body: { name: 'Release ready' } },
    { method: 'PATCH', path: '/api/boards/42/lists/8/', body: { position: 1 } },
  ]);
  await page.getByRole('button', { name: 'Release ready actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Delete list', exact: true }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete list', exact: true });
  await expect(confirm).toContainText('All cards');
  expect(requests.filter((r) => r.method === 'DELETE')).toHaveLength(0);
  await confirm.getByRole('button', { name: 'Delete list and cards', exact: true }).click();
  await expect(confirm.getByRole('alert')).toBeVisible();
  await expect(page.locator('[data-column-id="8"]')).toHaveCount(1);
  await confirm.getByRole('button', { name: 'Delete list and cards', exact: true }).click();
  await expect(confirm).toBeHidden();
  await expect(page.locator('[data-column-id="8"]')).toHaveCount(0);
  expect(requests.filter((r) => r.method === 'DELETE').map(({ path }) => path)).toEqual([
    '/api/boards/42/lists/8/',
    '/api/boards/42/lists/8/',
  ]);
  expect(requests.slice(requests.findLastIndex((r) => r.method === 'DELETE') + 1)).toContainEqual({
    method: 'GET',
    path: '/api/boards/42/lists/',
    body: null,
  });
  expect(requests.filter((r) => r.method === 'POST').map((r) => r.body)).toEqual([
    { name: 'Release' },
    { name: 'Release' },
  ]);
});

for (const { name, accountId, rosterUnavailable } of [
  { name: 'owner without a roster result', accountId: testBoard.owner, rosterUnavailable: true },
  { name: 'ADMIN with a view-only dashboard label', accountId: 701, rosterUnavailable: false },
]) {
  test(`mocked ${name} creates and deletes the first list on an empty board`, async ({ page }) => {
    const requests = await mockBoard(page, {
      viewOnly: true,
      empty: true,
      accountId,
      rosterUnavailable,
    });
    await navigateToBoard(page, '/boards/42?sprint=3');
    await expect(page.getByText('This board has no lists.')).toBeVisible();
    await page.locator('.sprint-add-list').click();
    const dialog = page.getByRole('dialog', { name: 'Add list', exact: true });
    await dialog.getByLabel('List name').fill('First list');
    await dialog.getByRole('button', { name: 'Add list', exact: true }).click();
    const actions = page.getByRole('button', { name: 'First list actions' });
    await actions.click();
    await page.getByRole('menuitem', { name: 'Delete list', exact: true }).click();
    await page.getByRole('button', { name: 'Delete list and cards', exact: true }).click();
    await expect(page.getByText('This board has no lists.')).toBeVisible();
    await expect(actions).toHaveCount(0);
    const listReads = requests.filter(({ path }) => path === '/api/boards/42/lists/');
    expect(listReads.map(({ method }) => method)).toEqual(['GET', 'POST', 'GET', 'GET']);
  });
}

test('mocked API pointer reorder moves a sparse list to the first index and survives reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests = await mockBoard(page, { positions: [1, 3], allowRefresh: true });
  await navigateToBoard(page, '/boards/42');
  const titles = page.locator('.sprint-column-title');
  await expect(titles).toHaveText(['In progress', 'Done']);

  const source = page.getByRole('button', { name: 'Drag list: Done', exact: true });
  const target = page.getByRole('button', { name: 'Drag list: In progress', exact: true });
  await source.scrollIntoViewIfNeeded();
  const from = await source.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error('List drag handles must be visible.');
  const x = from.x + from.width / 2;
  const y = from.y + from.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 8, y, { steps: 3 });
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'true');
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();

  await expect(titles).toHaveText(['Done', 'In progress']);
  const patch = requests.findIndex(({ method }) => method === 'PATCH');
  expect(requests[patch]).toEqual({
    method: 'PATCH',
    path: '/api/boards/42/lists/7/',
    body: { position: 0 },
  });
  expect(requests.slice(patch + 1)).toContainEqual({
    method: 'GET',
    path: '/api/boards/42/lists/',
    body: null,
  });
  await page.reload();
  await expect(titles).toHaveText(['Done', 'In progress']);
});

test('mocked API keyboard reorder moves the first contiguous list to the last index', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests = await mockBoard(page, { positions: [0, 1] });
  await navigateToBoard(page, '/boards/42');
  const titles = page.locator('.sprint-column-title');
  await expect(titles).toHaveText(['In progress', 'Done']);
  const handle = page.getByRole('button', { name: 'Drag list: In progress', exact: true });
  const dragWorkspace = page.locator('.sprint-drag-workspace');
  await handle.focus();
  await page.keyboard.press('Space');
  await expect(dragWorkspace).toHaveAttribute('data-dragging', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Move canceled.', { exact: true })).toBeVisible();
  await expect(handle).toBeFocused();
  expect(requests.filter(({ method }) => method === 'PATCH')).toHaveLength(0);

  await page.keyboard.press('Space');
  await expect(dragWorkspace).toHaveAttribute('data-dragging', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(
    page.locator(
      '[data-drop-target="true"][data-column-id], [data-drop-target="true"][data-status-id]',
    ),
  ).toHaveCount(1);
  await page.keyboard.press('Space');
  await expect(titles).toHaveText(['Done', 'In progress']);
  expect(requests.filter(({ method }) => method === 'PATCH')).toEqual([
    { method: 'PATCH', path: '/api/boards/42/lists/6/', body: { position: 1 } },
  ]);
});

test('mocked API list menu moves a sparse list to the middle and back to the last index', async ({
  page,
  isMobile,
}) => {
  const requests = await mockBoard(page, { positions: [1, 2, 4] });
  await navigateToBoard(page, '/boards/42');
  const titles = page.locator('.sprint-column-title');
  await expect(titles).toHaveText(['In progress', 'Done', 'Review']);
  if (isMobile)
    await page
      .getByRole('navigation', { name: 'Task statuses' })
      .getByRole('button', { name: /^Review/ })
      .click();
  const actions = page.getByRole('button', { name: 'Review actions', exact: true });
  await actions.click();
  await expect(page.getByRole('menuitem', { name: 'Move list later', exact: true })).toBeDisabled();
  await page.getByRole('menuitem', { name: 'Move list earlier', exact: true }).click();
  await expect(titles).toHaveText(['In progress', 'Review', 'Done']);
  await actions.click();
  await page.getByRole('menuitem', { name: 'Move list later', exact: true }).click();
  await expect(titles).toHaveText(['In progress', 'Done', 'Review']);
  expect(requests.filter(({ method }) => method === 'PATCH')).toEqual([
    { method: 'PATCH', path: '/api/boards/42/lists/8/', body: { position: 1 } },
    { method: 'PATCH', path: '/api/boards/42/lists/8/', body: { position: 2 } },
  ]);
});

test('mocked API rejected list reorder reports the error and keeps the saved order', async ({
  page,
}) => {
  const requests = await mockBoard(page, { positions: [2, 3], rejectReorder: true });
  await navigateToBoard(page, '/boards/42');
  const titles = page.locator('.sprint-column-title');
  await expect(titles).toHaveText(['In progress', 'Done']);
  await page.getByRole('button', { name: 'In progress actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Move list later', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'You do not have permission for this action.',
  );
  await expect(titles).toHaveText(['In progress', 'Done']);
  expect(requests.filter(({ method }) => method === 'PATCH')).toEqual([
    { method: 'PATCH', path: '/api/boards/42/lists/6/', body: { position: 1 } },
  ]);
});

for (const status of [401, 403, 404, 500])
  test(`mocked API ${status} is explicit and never falls back to demo`, async ({ page }) => {
    await mockBoard(page, { status });
    await navigateToBoard(page, '/sprint-board?board=42');
    if (status === 401)
      await expect(page.getByRole('heading', { name: 'Your session has expired' })).toBeVisible();
    else await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Implement real-time updates', { exact: true })).toHaveCount(0);
  });
test('mocked empty board and Persian RTL render without fabricated columns or progress', async ({
  page,
}) => {
  await mockBoard(page, {
    empty: true,
    sprintStatus: { sprint_start_at: '2026-11-23T18:48:00+03:30', elapsed_days: 0 },
  });
  await navigateToBoard(page, '/sprint-board?board=42&lang=fa');
  await expect(page.locator('.sprint-add-list')).toBeVisible();
  await expect(page.locator('.sprint-column-slot')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await navigateToBoard(page, '/boards/42/info?sprint=3&lang=fa');
  const header = page.locator('#sprint-workspace');
  await expect(header.locator('time')).toHaveText('۲ آذر ۱۴۰۵، ۱۵:۱۸');
  await expect(header.getByText('۰ روز سپری‌شده', { exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true);
});

test('mocked owned-board chooser navigates using the real integer board identity', async ({
  page,
}) => {
  await mockBoard(page);
  await navigateToBoard(page, '/sprint-board');
  await page.getByRole('link', { name: 'API board', exact: true }).click();
  await expect(page).toHaveURL('/boards/42?sprint=3');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
});

test('mocked failed search retains a list draft and labels cached rows as previous results', async ({
  page,
}) => {
  await mockBoard(page);
  await page.route('**/api/boards/42/lists/?search=broken', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    await route.fulfill({ status: 400, json: { detail: 'Invalid search' } });
  });
  await navigateToBoard(page, '/sprint-board?board=42');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('broken');
  await page.locator('.sprint-add-list').click();
  const dialog = page.getByRole('dialog', { name: 'Add list', exact: true });
  await dialog.getByLabel('List name').fill('Preserved draft');
  await expect(
    page.getByText('Showing the last available results; refreshing failed.'),
  ).toBeAttached();
  await expect(dialog.getByLabel('List name')).toHaveValue('Preserved draft');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
});

test('mocked delayed search retains useful rows while loading and never applies an obsolete response', async ({
  page,
  isMobile,
}) => {
  await mockBoard(page);
  const oldResponse = holdResponse();
  const oldFinished = holdResponse();
  const newResponse = holdResponse();
  const doneList = { ...testList, id: 7, name: 'Done', position: 2, cards: [] };
  await page.route('**/api/boards/42/lists/?search=*', async (route) => {
    const search = new URL(route.request().url()).searchParams.get('search');
    if (search === 'old') {
      await oldResponse.pending;
      await route.fulfill({
        json: {
          ...testKanban,
          lists: [
            { ...testList, cards: [] },
            { ...doneList, cards: [{ ...testCard, title: 'Obsolete response' }] },
          ],
        },
      });
      oldFinished.release();
    } else if (search === 'new') {
      await newResponse.pending;
      await route.fulfill({
        json: {
          ...testKanban,
          lists: [{ ...testList, cards: [{ ...testCard, title: 'Newest response' }] }, doneList],
        },
      });
    } else if (search === 'broken') {
      await route.fulfill({ status: 400, json: { detail: 'Invalid search' } });
    } else {
      await route.fallback();
    }
  });
  await navigateToBoard(page, '/sprint-board?board=42');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  const strip = page.getByRole('navigation', { name: 'Task statuses', exact: true });
  const inProgress = strip.getByRole('button', { name: /^In progress/ });
  const done = strip.getByRole('button', { name: /^Done/ });
  if (isMobile) await done.click();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox');
  const oldRequested = page.waitForRequest('**/api/boards/42/lists/?search=old');
  await search.fill('old');
  await oldRequested;
  if (isMobile) await expect(done).toHaveAttribute('aria-pressed', 'true');
  else await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await expect(page.getByText('Refreshing…', { exact: true })).toBeVisible();
  const newRequested = page.waitForRequest('**/api/boards/42/lists/?search=new');
  await search.fill('new');
  await newRequested;
  if (isMobile) await expect(done).toHaveAttribute('aria-pressed', 'true');
  newResponse.release();
  await expect(page.getByRole('button', { name: 'Newest response', exact: true })).toBeVisible();
  if (isMobile) await expect(inProgress).toHaveAttribute('aria-pressed', 'true');
  oldResponse.release();
  await oldFinished.pending;
  await expect(page.getByRole('button', { name: 'Obsolete response', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Newest response', exact: true })).toBeVisible();
  await expect(search).toBeFocused();
  await expect(page.getByRole('dialog', { name: 'Card details' })).toBeHidden();
  if (isMobile) {
    await expect(inProgress).toHaveAttribute('aria-pressed', 'true');
    await done.click();
    await search.fill('broken');
    await expect(page.getByText('Previous results', { exact: true })).toBeVisible();
    await expect(done).toHaveAttribute('aria-pressed', 'true');
    await search.fill('missing');
    await expect(page.getByText(/0 matching tasks/)).toBeVisible();
    await expect(done).toHaveAttribute('aria-pressed', 'true');
    await search.clear();
    await expect(inProgress).toContainText('1');
    await expect(done).toHaveAttribute('aria-pressed', 'true');
  }
});

async function refetchStaleBoard(page: Page) {
  await page.clock.fastForward(31_000);
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true })),
  );
}

test('mocked permission revocation after a successful load hides private board details without expiring the session', async ({
  page,
}) => {
  await page.clock.install();
  await mockBoard(page);
  await navigateToBoard(page, '/sprint-board?board=42');
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  await expect(cardDetails(page)).toBeVisible();
  await page.route('**/api/boards/42/lists/', (route) =>
    route.fulfill({ status: 403, json: { detail: 'Permission changed' } }),
  );
  await refetchStaleBoard(page);
  await expect(page.getByRole('alert')).toContainText(
    'You do not have permission for this action.',
  );
  await expect(page.locator('.sprint-task-card')).toHaveCount(0);
  await expect(cardDetails(page)).toHaveCount(0);
  await expect(page.getByText(/Authentication required/)).toHaveCount(0);
});

test('mocked remote deletion removes selected details after canonical refetch', async ({
  page,
}) => {
  await page.clock.install();
  await mockBoard(page);
  await navigateToBoard(page, '/sprint-board?board=42');
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  const details = cardDetails(page);
  await expect(details.getByRole('button', { name: 'Status', exact: true })).toBeEnabled();
  await page.route('**/api/boards/42/lists/', (route) =>
    route.fulfill({
      json: { ...testKanban, lists: [{ ...testList, cards: [] }] },
    }),
  );
  await refetchStaleBoard(page);
  await expect(page.getByText(/selected task is absent/)).toBeVisible();
  await expect(details).toBeHidden();
  await expect(page.locator('.sprint-task-card')).toHaveCount(0);
});

test('mocked confirmed list save with failed refresh reports stale data and retries reads without duplicating the write', async ({
  page,
  isMobile,
}) => {
  const requests = await mockBoard(page);
  let failReads = false;
  await page.route('**/api/boards/42/lists/', (route) =>
    failReads && route.request().method() === 'GET'
      ? route.fulfill({ status: 503, json: { detail: 'Unavailable' } })
      : route.fallback(),
  );
  await navigateToBoard(page, '/sprint-board?board=42');
  await page.locator('.sprint-add-list').click();
  const dialog = page.getByRole('dialog', { name: 'Add list', exact: true });
  await dialog.getByLabel('List name').fill('Saved remotely');
  failReads = true;
  await dialog.getByRole('button', { name: 'Add list', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByText('Showing the last available results; refreshing failed.'),
  ).toBeVisible();
  if (isMobile)
    await page
      .getByRole('navigation', { name: 'Task statuses' })
      .getByRole('button', { name: 'In progress 1', exact: true })
      .click();
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await expect(page.locator('[data-column-id="8"], [data-status-id="8"]').first()).toBeAttached();
  failReads = false;
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(
    page.getByText('Showing the last available results; refreshing failed.'),
  ).toHaveCount(0);
  expect(requests.filter((r) => r.method === 'POST')).toHaveLength(1);
});

test('mocked unsupported API writes remain inert through pointer, keyboard, menus and drag', async ({
  page,
  isMobile,
}) => {
  const requests = await mockBoard(page, { viewOnly: true });
  await navigateToBoard(page, '/sprint-board?board=42');
  const task = page.getByRole('button', { name: 'Server task', exact: true });
  await task.waitFor();
  await expect(page.getByRole('button', { name: 'Add list', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'In progress actions', exact: true })).toHaveCount(
    0,
  );
  const create = page.locator(isMobile ? '.sprint-mobile-create' : '.sprint-topbar-create');
  await expect(create).toBeDisabled();
  await create.click({ force: true });
  const handle = page.getByRole('button', { name: 'Drag task: KB-101', exact: true });
  await expect(handle).toBeDisabled();
  const bounds = await handle.boundingBox();
  if (!bounds) throw new Error('The disabled drag handle must remain discoverable.');
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 90, bounds.y + 90, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('.sprint-drag-workspace')).toHaveAttribute('data-dragging', 'false');
  await task.focus();
  await page.keyboard.press('Enter');
  const details = cardDetails(page);
  await expect(details.getByRole('button', { name: 'Status', exact: true })).toBeDisabled();
  await expect(details.getByRole('button', { name: 'Edit date' })).toHaveCount(0);
  await expect(details.getByText(/Nov 12, 2026/)).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Choose due date' })).toHaveCount(0);
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('dialog', { name: /Create task/ })).toHaveCount(0);
  expect(requests.every((r) => r.method === 'GET')).toBe(true);
});

test('mocked archive uses public keys and keeps access dialogs available on demand', async ({
  page,
}) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script' && request.url().includes('/board-settings-'))
      scripts.push(request.url());
  });
  await mockBoard(page);
  const archived = { board_id: 42, board_list_id: 6, is_archived: true };
  await page.route('**/api/boards/42/cards/', (route) =>
    route.fulfill({
      json: [
        { ...archived, id: 10021, title: 'Retired', card_number: 321 },
        { ...archived, id: 10022, title: 'Legacy' },
      ],
    }),
  );
  await navigateToBoard(page, '/boards/42');
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await expect(settings).toBeVisible();
  expect(scripts).toHaveLength(0);
  for (const [item, title] of [
    ['Archive Items', 'Archive Items'],
    ['Visibility: Private', 'Board visibility'],
    ['Collaborators', 'Collaborators'],
  ] as const) {
    await settings.click();
    await page.getByRole('menuitem', { name: item }).click();
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog).toBeVisible();
    if (item === 'Archive Items') {
      await expect(dialog).toContainText('KB-321');
      await expect(dialog).toContainText('Legacy');
      await expect(dialog).not.toContainText(/KB-1002[12]/);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
  expect(scripts).toHaveLength(1);
});
for (const boardId of [42, 43]) {
  test(`public card key survives a direct link and refresh on board ${boardId}`, async ({
    page,
  }) => {
    const card = { ...testCard, id: 10000 + boardId, card_number: 101 };
    await mockBoard(page, { allowRefresh: true });
    await page.route(`**/api/boards/${boardId}/`, (route) =>
      route.fulfill({ json: { ...testBoard, id: boardId } }),
    );
    await page.route(`**/api/boards/${boardId}/status/**`, (route) =>
      route.fulfill({ json: { ...testStatus, board_id: boardId } }),
    );
    await page.route(`**/api/boards/${boardId}/filters/**`, (route) =>
      route.fulfill({ json: { ...testFilterOptions, board_id: boardId } }),
    );
    await page.route(`**/api/boards/${boardId}/lists/**`, (route) =>
      route.fulfill({
        json: {
          board: { ...testKanban.board, id: boardId },
          lists: [{ ...testList, cards: [card] }],
        },
      }),
    );
    await page.route(`**/api/boards/cards/${card.id}/`, (route) =>
      route.fulfill({
        json: { ...card, board_id: boardId, board_list_id: testList.id, checklist: null },
      }),
    );
    await page.route(`**/api/boards/cards/${card.id}/checklists/`, (route) =>
      route.fulfill({ json: [] }),
    );
    const path = `/boards/${boardId}?sprint=3&task=${card.id}`;
    for (const open of [() => page.goto(path), () => page.reload()]) {
      const response = page.waitForResponse((r) =>
        r.url().endsWith(`/api/boards/cards/${card.id}/`),
      );
      await open();
      await expect(page.locator('.sprint-task-card__key')).toHaveText('KB-101');
      await response;
      await expect(cardDetails(page)).toContainText(`KB-${card.id}`);
    }
    await closeCardDetails(cardDetails(page));
    await expect(page).toHaveURL(`/boards/${boardId}?sprint=3`);
    await page.getByRole('button', { name: card.title, exact: true }).click();
    await expect(page).toHaveURL(path);
  });
}
for (const lang of ['en', 'fa']) {
  test(`dense board ${lang} keeps controls inside narrow cards`, async ({ page }) => {
    await mockBoard(page, {
      positions: [0, 1, 2, 3, 4, 5, 6],
      cards: [
        {
          ...testCard,
          card_number: 12345678,
          title:
            lang === 'fa'
              ? 'بررسی طراحی کارت و برنامه‌ریزی برای انتشار نسخه جدید'
              : 'Review the release plan and verify dashboard navigation',
          is_completed: true,
          completed_at: testCard.updated_at,
          labels: [
            { id: 2, name: 'Engineering' },
            { id: 3, name: 'Release' },
            { id: 4, name: 'QA-LongUnbrokenLabelForTesting' },
          ],
          assignees: [...testCard.assignees, { id: 9, display_name: 'Creator' }],
        },
        { ...testCard, id: 10002, position: 3 },
      ],
    });
    await navigateToBoard(
      page,
      `/sprint-board?board=42&lang=${lang}&theme=${lang === 'fa' ? 'dark' : 'light'}`,
    );
    const card = page.locator('.sprint-task-card').first();

    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 812 });
      await expect(card).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(card.getByRole('checkbox')).toBeChecked();
      await expect(card.locator('input + span')).toHaveCSS('background-color', 'rgb(33, 110, 78)');
      const geometry = await card.evaluate((node) => {
        const bounds = node.getBoundingClientRect();
        const controls = Array.from(
          node.querySelectorAll(
            'button,input,.sprint-priority,.sprint-task-card__key,.sprint-task-label,.sprint-task-card__metadata,.sprint-task-card__people',
          ),
        ).map((el) => el.getBoundingClientRect());
        return {
          inside: controls.every(
            (r) => r.left >= bounds.left - 1 && r.right <= bounds.right + 1 && r.width > 0,
          ),
          overlap: controls.some((a, i) =>
            controls
              .slice(i + 1)
              .some(
                (b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
              ),
          ),
          bottom: node.querySelector('h4')?.getBoundingClientRect().bottom,
          overflow: node.scrollWidth - node.clientWidth,
        };
      });
      expect(geometry.inside).toBe(true);
      expect(geometry.overlap).toBe(false);
      expect(geometry.overflow).toBeLessThanOrEqual(1);
      if (width === 375) expect(geometry.bottom).toBeLessThan(720);
      if (width >= 768)
        await expect(page.locator('.sprint-column-slot').first()).toHaveCSS('min-width', '260px');
      await card.locator('.sprint-task-card__actions button').click();
      await expect(page.getByRole('menu')).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });
}

test('mocked completed cards use server completion regardless of list name', async ({ page }) => {
  await mockBoard(page);
  await page.route('**/api/boards/42/lists/', (route) =>
    route.fulfill({
      json: {
        ...testKanban,
        lists: [
          {
            ...testList,
            name: 'Review',
            cards: [
              {
                ...testCard,
                is_completed: true,
                completed_at: testCard.updated_at,
                done_label: { id: 3, name: 'Delivered' },
              },
            ],
          },
        ],
      },
    }),
  );
  await navigateToBoard(page, '/sprint-board?board=42');
  await expect(page.locator('.sprint-task-card')).toHaveAttribute('data-completed', 'true');
  await expect(page.locator('.sprint-task-card')).toContainText('KB-101');
});
