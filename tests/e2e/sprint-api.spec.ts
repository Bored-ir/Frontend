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
} from '../../src/features/boards/api/board-test-fixtures';

async function navigateToBoard(page: Page, path: string) {
  // Keep the authenticated memory session while changing the application route.
  await page.evaluate((to) => {
    history.pushState({}, '', to);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

type MockOptions = {
  failCreate?: boolean;
  status?: number;
  viewOnly?: boolean;
  empty?: boolean;
  description?: string;
  sprintStatus?: Partial<typeof testStatus>;
};
async function mockBoard(page: Page, options: MockOptions = {}) {
  const board = { ...testBoard, description: options.description ?? testBoard.description };
  let lists = options.empty
    ? []
    : [structuredClone(testList), { ...testList, id: 7, name: 'Done', position: 2, cards: [] }];
  const requests: Array<{ method: string; path: string; body: unknown }> = [];
  let failCreate = options.failCreate ?? false;
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces');
  await page.route('**/api/accounts/refresh/', (route) => route.fulfill({ status: 401, json: {} }));
  await page.route('**/api/boards/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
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
    if (url.pathname === '/api/boards/cards/10001/checklist/') {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.pathname.endsWith('/members/')) {
      await route.fulfill({ json: testMembers });
      return;
    }
    if (url.pathname.endsWith('/comments/')) {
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
          position: 3,
          cards: [],
        };
        lists.push(created);
        await route.fulfill({ status: 201, json: created });
        return;
      }
      let filtered = lists;
      if (url.searchParams.has('search'))
        filtered = lists.map((list) => ({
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
    const match = /\/lists\/(\d+)\/$/.exec(url.pathname);
    if (match) {
      const id = Number(match[1]);
      if (method === 'DELETE') {
        lists = lists.filter((l) => l.id !== id);
        await route.fulfill({ status: 204 });
        return;
      }
      const input = request.postDataJSON();
      lists = lists.map((l) => (l.id === id ? { ...l, ...input } : l));
      await route.fulfill({ json: lists.find((l) => l.id === id) });
      return;
    }
    await route.fulfill({ json: board });
  });
  return requests;
}

test('mocked API reads show server metadata, priorities, summaries, assignee and honest unavailable controls', async ({
  page,
  isMobile,
}) => {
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
  await expect(header.getByText(testBoard.description, { exact: true })).toBeVisible();
  await expect(header.getByText('13 days remaining', { exact: true })).toBeVisible();
  await expect(header.locator('.sprint-heading-dates')).toHaveText(/Nov 12.*26, 2026/);
  await expect(header.locator('time')).toHaveText('Nov 12, 2026, 12:15 AM');
  await expect(header.locator('time')).toHaveAttribute(
    'datetime',
    testStatus.sprint_start_at ?? '',
  );
  await expect(header.getByText('1 day elapsed', { exact: true })).toBeVisible();
  await expect(page.locator('.sprint-task-card')).toContainText('KB-101');
  await expect(page.locator('.sprint-task-card')).toContainText('High');
  const summary = page.getByRole('region', { name: 'Sprint statistics' });
  await expect(summary).toContainText('20%');
  const timelineFill = summary.getByRole('progressbar', { name: 'Timeline', exact: true });
  const timelineGradient = await timelineFill
    .locator('div')
    .evaluate((fill) => getComputedStyle(fill).backgroundImage);
  expect(timelineGradient).toMatch(/^linear-gradient/);
  for (const name of ['Sprint progress', 'Board progress', 'Capacity']) {
    await expect(summary.getByRole('progressbar', { name, exact: true }).locator('div')).toHaveCSS(
      'background-image',
      timelineGradient,
    );
  }
  await expect(page.locator('.sprint-board')).not.toContainText('Aria Chen');
  if (!isMobile) {
    await expect(
      page.locator('.sprint-sidebar').getByRole('button', {
        name: 'Select sprint · API board · Sprint 3',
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
test('mocked API search, filters, clearing and selected task survive successful refetch', async ({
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
  await expect(page.getByText(/selected task is absent/)).toBeVisible();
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

for (const [sprintStatus, remaining] of [
  [{ remaining_days: 1 }, '1 day remaining'],
  [{ remaining_days: 0 }, '0 days remaining'],
  [{ remaining_days: 0, is_sprint_overdue: true }, 'Overdue'],
  [{ sprint_start_at: null }, null],
] as const) {
  test(`mocked API header timeline shows ${remaining ?? 'no date or count'} with an empty description`, async ({
    page,
  }) => {
    await mockBoard(page, { description: '  ', sprintStatus });
    await navigateToBoard(page, '/sprint-board?board=42');
    const header = page.locator('.sprint-board-heading');
    await expect(header.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(header.locator('.sprint-heading-description')).toHaveCount(0);
    if (remaining) {
      await expect(header.getByText(remaining, { exact: true })).toBeVisible();
    } else {
      await expect(page.getByRole('region', { name: 'Sprint statistics' })).toBeVisible();
      await expect(header.locator('.sprint-heading-timing')).toHaveCount(0);
      await expect(header.locator('.sprint-heading-start')).toHaveCount(0);
    }
  });
}
test('mocked API list create preserves failed draft, then rename, reorder and confirmed cascading delete', async ({
  page,
  isMobile,
}) => {
  const requests = await mockBoard(page, { failCreate: true });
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
  await page.getByRole('menuitem', { name: 'Move list earlier', exact: true }).click();
  await expect
    .poll(() =>
      requests.some((r) => r.method === 'PATCH' && JSON.stringify(r.body) === '{"position":2}'),
    )
    .toBe(true);
  await page.getByRole('button', { name: 'Release ready actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Delete list', exact: true }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete list', exact: true });
  await expect(confirm).toContainText('All cards');
  expect(requests.filter((r) => r.method === 'DELETE')).toHaveLength(0);
  await confirm.getByRole('button', { name: 'Delete list and cards', exact: true }).click();
  await expect(confirm).toBeHidden();
  await expect(page.locator('[data-column-id="8"]')).toHaveCount(0);
  expect(requests.filter((r) => r.method === 'DELETE')).toHaveLength(1);
  expect(requests.filter((r) => r.method === 'POST').map((r) => r.body)).toEqual([
    { name: 'Release' },
    { name: 'Release' },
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
  const header = page.locator('.sprint-board-heading');
  await expect(header.locator('time')).toHaveText('۲ آذر ۱۴۰۵، ۱۸:۴۸');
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
}) => {
  await mockBoard(page);
  let releaseOld: () => void = () => {};
  let finishOld: () => void = () => {};
  const oldGate = new Promise<void>((resolve) => {
    releaseOld = resolve;
  });
  const oldFinished = new Promise<void>((resolve) => {
    finishOld = resolve;
  });
  let oldRequested = false;
  await page.route('**/api/boards/42/lists/?search=*', async (route) => {
    if (new URL(route.request().url()).searchParams.get('search') === 'old') {
      oldRequested = true;
      await oldGate;
      await route.fulfill({
        json: {
          ...testKanban,
          lists: [{ ...testList, cards: [{ ...testCard, title: 'Obsolete response' }] }],
        },
      });
      finishOld();
    } else {
      await route.fulfill({
        json: {
          ...testKanban,
          lists: [{ ...testList, cards: [{ ...testCard, title: 'Newest response' }] }],
        },
      });
    }
  });
  await navigateToBoard(page, '/sprint-board?board=42');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('old');
  await expect.poll(() => oldRequested).toBe(true);
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await expect(page.getByText('Refreshing…', { exact: true })).toBeVisible();
  await page.getByRole('searchbox').fill('new');
  await expect(page.getByRole('button', { name: 'Newest response', exact: true })).toBeVisible();
  releaseOld();
  await oldFinished;
  await expect(page.getByRole('button', { name: 'Obsolete response', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Newest response', exact: true })).toBeVisible();
});

test('mocked permission revocation after a successful load hides private board details without expiring the session', async ({
  page,
  isMobile,
}) => {
  await mockBoard(page);
  await page.route('**/api/boards/42/lists/?search=revoked', (route) =>
    route.fulfill({ status: 403, json: { detail: 'Permission changed' } }),
  );
  await navigateToBoard(page, '/sprint-board?board=42');
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  await expect(cardDetails(page)).toBeVisible();
  const search = await openBoardSearch(page, isMobile);
  await search.fill('revoked');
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
  await mockBoard(page);
  let deleted = false;
  await page.route('**/api/boards/42/lists/', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({
          json: { ...testKanban, lists: [{ ...testList, cards: deleted ? [] : [testCard] }] },
        })
      : route.fallback(),
  );
  await navigateToBoard(page, '/sprint-board?board=42');
  await page.getByRole('button', { name: 'Server task', exact: true }).click();
  await expect(cardDetails(page)).toBeVisible();
  // Keep selection; only dismiss the overlay so list actions are clickable.
  await closeCardDetails(cardDetails(page));
  await page.getByRole('button', { name: 'In progress actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Rename list', exact: true }).click();
  deleted = true;
  const dialog = page.getByRole('dialog', { name: 'Rename list', exact: true });
  await dialog.getByLabel('List name').fill('Renamed');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/selected task is absent/)).toBeVisible();
  await expect(page.locator('.sprint-task-card')).toHaveCount(0);
  await expect(cardDetails(page)).toHaveCount(0);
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
