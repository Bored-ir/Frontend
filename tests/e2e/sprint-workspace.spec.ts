import { expect, test, type Page } from '@playwright/test';
import { selectHeaderSetting } from './header-settings';
import { installBurndownMocks } from './burndown-mocks';
import { installRetroMocks, retroFixture } from './retrospective-mocks';
import { selectWorkspaceSprint, workspaceSprintPicker } from './sprint-selector';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { activity, boardDetail, dashboard } from '../fixtures/catalog';
import { testCard, testKanban, testList } from '../../src/features/boards/api/board-test-fixtures';

async function workspaceSidebar(page: Page, isMobile: boolean, button = 'More') {
  const sidebar = page.locator('.sprint-sidebar');
  if (isMobile && !(await sidebar.isVisible()))
    await page
      .getByRole('navigation', { name: 'Mobile navigation', exact: true })
      .getByRole('button', { name: button, exact: true })
      .click();
  await expect(sidebar).toBeVisible();
  return sidebar.getByRole('navigation', { name: 'Workspace', exact: true });
}

test('mocked workspace shares sprint selection, navigation and browser history', async ({
  page,
  isMobile,
}) => {
  const state = await installCatalogMocks(page);
  const retrospective = await installRetroMocks(page, state, [retroFixture()]);
  const burndown = await installBurndownMocks(page, state);
  const statusSprints: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/api/boards/21/status/')
      statusSprints.push(url.searchParams.get('sprint_number') ?? '');
  });
  await page.route('**/api/boards/21/lists/', (route) =>
    route.fulfill({
      json: {
        board: { ...testKanban.board, id: 21, name: boardDetail.name },
        lists: [
          {
            ...testList,
            cards: [
              testCard,
              { ...testCard, id: 10002, title: 'Earlier sprint task', sprint_number: 8 },
            ],
          },
        ],
      },
    }),
  );
  await loginToCatalog(page, '/boards/21?lang=en&theme=dark');
  const search = '?lang=en&theme=dark&sprint=';
  await expect(page).toHaveURL('/boards/21' + search + '3');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Earlier sprint task', exact: true })).toHaveCount(
    0,
  );

  const sidebar = await workspaceSidebar(page, isMobile);
  await expect(sidebar.getByRole('link')).toHaveText([
    'Sprint Board',
    'Retrospective',
    'Burndown Chart',
    'Activity Logs',
  ]);
  await expect(sidebar.getByRole('link', { name: 'Sprint Board', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(sidebar.getByRole('link', { name: 'Activity Logs', exact: true })).toHaveAttribute(
    'href',
    '/boards/21/logs' + search + '3',
  );
  await sidebar.getByRole('link', { name: 'Retrospective', exact: true }).click();
  await expect(page).toHaveURL('/boards/21/retrospective' + search + '3');
  await expect(page.getByText('No retrospective is available for this sprint.')).toBeVisible();
  await expect(
    page.locator('.retro-api header').getByRole('button', { name: 'Sprint', exact: true }),
  ).toHaveCount(0);
  await selectWorkspaceSprint(page, 8);
  await expect(page).toHaveURL('/boards/21/retrospective' + search + '8');
  await expect(page.getByRole('heading', { name: 'What went well' })).toBeVisible();
  const retroSidebar = await workspaceSidebar(page, isMobile);
  await expect(
    retroSidebar.getByRole('link', { name: 'Retrospective', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await retroSidebar.getByRole('link', { name: 'Burndown Chart', exact: true }).click();
  await expect(page).toHaveURL('/boards/21/burndown' + search + '8');
  await expect(page.getByText('No reports match the active filters.').first()).toBeVisible();
  if (isMobile) {
    await expect(page.getByRole('dialog', { name: 'Workspace', exact: true })).toBeHidden();
  }
  await workspaceSidebar(page, isMobile);
  await expect(workspaceSprintPicker(page)).toContainText('Sprint 8');
  await selectWorkspaceSprint(page, 10);
  await expect(page).toHaveURL('/boards/21/burndown' + search + '10');
  await expect(page.getByText('No reports match the active filters.').first()).toBeVisible();
  await page.goBack();
  await workspaceSidebar(page, isMobile);
  await expect(workspaceSprintPicker(page)).toContainText('Sprint 8');
  await page.goForward();
  await workspaceSidebar(page, isMobile);
  await expect(workspaceSprintPicker(page)).toContainText('Sprint 10');
  await selectWorkspaceSprint(page, 8);

  await (
    await workspaceSidebar(page, isMobile)
  )
    .getByRole('link', { name: 'Sprint Board', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Earlier sprint task', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toHaveCount(0);
  await expect(page).toHaveURL('/boards/21' + search + '8');
  await expect(page.locator('.sprint-board-heading').getByRole('spinbutton')).toHaveCount(0);
  await workspaceSidebar(page, isMobile);
  const sprintPicker = page.getByRole('button', {
    name: /Select sprint.*Software Engineering.*Sprint 8/,
  });
  await expect(sprintPicker).toContainText('Software Engineering');
  await expect(sprintPicker).toContainText('Sprint 8');
  await sprintPicker.click();
  await expect(page.getByRole('menuitemradio', { name: 'Sprint 8', checked: true })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Other sprint…' }).click();
  const sprintDialog = page.getByRole('dialog', { name: 'Select sprint', exact: true });
  const sprintInput = sprintDialog.getByRole('spinbutton', { name: 'Sprint number' });
  await sprintInput.fill('0');
  await sprintDialog.getByRole('button', { name: 'View sprint' }).click();
  await expect(page).toHaveURL('/boards/21' + search + '8');
  await sprintInput.fill('3');
  await sprintDialog.getByRole('button', { name: 'View sprint' }).click();
  await expect(page).toHaveURL('/boards/21' + search + '3');
  await page.goBack();
  await expect(page).toHaveURL('/boards/21' + search + '8');
  await workspaceSidebar(page, isMobile);
  await sprintPicker.click();
  await page.getByRole('menuitemradio', { name: 'Sprint 3', exact: true }).click();
  await expect(page).toHaveURL('/boards/21' + search + '3');
  await expect.poll(() => [...new Set(statusSprints)]).toEqual(['3', '8', '10']);
  expect(retrospective.requests).toEqual(['GET boards/21/', 'GET 108/']);
  expect(burndown.requests.map(({ query }) => query)).toEqual([
    { sprint_number: '8' },
    { sprint_number: '10' },
  ]);
  expect(state.requests.filter((request) => request.includes('activities'))).toEqual([]);
});

test('mocked mobile workspace links preserve sprint context, history and narrow localized labels', async ({
  page,
  isMobile,
}, testInfo) => {
  test.skip(!isMobile, 'The bottom bar is only shown on mobile.');
  const catalog = await installCatalogMocks(page);
  await installRetroMocks(page, catalog, []);
  await installBurndownMocks(page, catalog);
  await loginToCatalog(page, '/boards/21?lang=en&theme=dark&sprint=3');
  const bar = page.getByRole('navigation', { name: 'Mobile navigation', exact: true });
  const destinations = [
    ['Sprint Board', '/boards/21'],
    ['Retrospective', '/boards/21/retrospective'],
    ['Burndown', '/boards/21/burndown'],
  ] as const;
  const board = bar.getByRole('link', { name: 'Sprint Board', exact: true });
  const retrospective = bar.getByRole('link', { name: 'Retrospective', exact: true });
  const burndown = bar.getByRole('link', { name: 'Burndown', exact: true });
  const create = bar.getByRole('button', { name: 'Create Task', exact: true });
  const more = bar.getByRole('button', { name: 'More', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Workspace', exact: true });

  async function expectLinks(active: string, sprint: number) {
    await expect(bar.getByRole('link')).toHaveText(destinations.map(([label]) => label));
    for (const [label, path] of destinations) {
      await expect(bar.getByRole('link', { name: label, exact: true })).toHaveAttribute(
        'href',
        `${path}?lang=en&theme=dark&sprint=${sprint}`,
      );
    }
    await expect(bar.locator('[aria-current="page"]')).toHaveText(active);
  }

  await expectLinks('Sprint Board', 3);
  await expect(create).toBeEnabled();
  await expect(bar.locator(':scope > *')).toHaveText([
    'More',
    'Sprint Board',
    '',
    'Retrospective',
    'Burndown',
  ]);
  await retrospective.click();
  await expect(page).toHaveURL('/boards/21/retrospective?lang=en&theme=dark&sprint=3');
  await expectLinks('Retrospective', 3);
  await expect(create).toHaveCount(0);

  await more.click();
  await expect(drawer).toBeVisible();
  const drawerLinks = drawer.getByRole('navigation', { name: 'Workspace', exact: true });
  await expect(drawerLinks.getByRole('link')).toHaveText([
    'Sprint Board',
    'Retrospective',
    'Burndown Chart',
    'Activity Logs',
  ]);
  await drawer.getByRole('button', { name: /Select sprint.*Sprint 3/ }).click();
  await drawer.getByRole('menuitemradio', { name: 'Sprint 2', exact: true }).click();
  await expect(page).toHaveURL('/boards/21/retrospective?lang=en&theme=dark&sprint=2');
  await expect(drawer).toBeHidden();
  await expect(more).toHaveAttribute('aria-expanded', 'false');

  await burndown.click();
  await expect(page).toHaveURL('/boards/21/burndown?lang=en&theme=dark&sprint=2');
  await expectLinks('Burndown', 2);
  await expect(create).toHaveCount(0);
  await board.click();
  await expect(page).toHaveURL('/boards/21?lang=en&theme=dark&sprint=2');
  await expectLinks('Sprint Board', 2);
  await page.goBack();
  await expect(page).toHaveURL('/boards/21/burndown?lang=en&theme=dark&sprint=2');
  await expectLinks('Burndown', 2);
  await page.goForward();
  await expect(page).toHaveURL('/boards/21?lang=en&theme=dark&sprint=2');
  await expectLinks('Sprint Board', 2);

  const bottomBar = page.locator('.sprint-bottom-navigation');
  for (const language of ['en', 'fa']) {
    if (language === 'fa') {
      await selectHeaderSetting(page, 'language');
      await expect(bottomBar).toHaveAttribute('dir', 'rtl');
      await expect(bottomBar.locator(':scope > *')).toHaveText([
        'بیشتر',
        'برد اسپرینت',
        '',
        'بازنگری اسپرینت',
        'فرسایش',
      ]);
      await expect(
        bottomBar.getByRole('link', { name: 'برد اسپرینت', exact: true }),
      ).toHaveAttribute('aria-current', 'page');
    }
    for (const width of [320, 360, 430]) {
      await page.setViewportSize({ width, height: 780 });
      await expect
        .poll(() =>
          bottomBar.evaluate((element) => {
            const barBounds = element.getBoundingClientRect();
            return (
              barBounds.left >= 0 &&
              barBounds.right <= window.innerWidth &&
              Array.from(element.querySelectorAll('a > span, button > span')).every((label) => {
                const control = label.closest('a,button')?.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(label);
                return (
                  control &&
                  control.width >= 44 &&
                  control.height >= 44 &&
                  Array.from(range.getClientRects()).every(
                    (line) => line.left >= control.left && line.right <= control.right,
                  )
                );
              })
            );
          }),
        )
        .toBe(true);
      if (width === 320) {
        await page.screenshot({
          path: testInfo.outputPath(`bottom-bar-${language}.png`),
          scale: 'css',
        });
      }
    }
  }
});

test('boards without a valid current sprint do not request reports until one is selected', async ({
  page,
}) => {
  const catalog = await installCatalogMocks(page);
  const board = catalog.boards.find((item) => item.id === 21);
  if (!board) throw new Error('Expected board fixture');
  catalog.boards[0] = { ...board, current_sprint_number: 0 };
  const retro = await installRetroMocks(page, catalog, []);
  const burndown = await installBurndownMocks(page, catalog);
  await page.route('**/api/boards/21/status/**', (route) =>
    route.fulfill({ status: 404, json: { detail: 'Board status unavailable' } }),
  );
  await loginToCatalog(page, '/boards/21/retrospective?sprint=0');
  await expect(page.getByText('Select a sprint to view its retrospective.')).toBeVisible();
  expect(retro.requests).toEqual([]);
  await page.goto('/boards/21/burndown?sprint=0');
  await expect(page.getByText('Select a sprint to view its reports.')).toBeVisible();
  expect(burndown.requests).toEqual([]);
  await selectWorkspaceSprint(page, 23);
  await expect(page).toHaveURL('/boards/21/burndown?sprint=23');
  await expect(page.getByRole('heading', { name: 'Reported daily effort' })).toBeVisible();
  expect(burndown.requests.map(({ query }) => query)).toEqual([{ sprint_number: '23' }]);
});

test('mocked activity timeline requests only permission-gated board pages and retries without duplicating rows', async ({
  page,
}) => {
  const state = await installCatalogMocks(page);
  const requested: Array<[string | null, string | null]> = [];
  let releaseAccess = () => {};
  let releaseInitialPage = () => {};
  const accessCheck = new Promise<void>((resolve) => {
    releaseAccess = resolve;
  });
  const initialPage = new Promise<void>((resolve) => {
    releaseInitialPage = resolve;
  });
  await page.route('**/api/boards/dashboard/**', async (route) => {
    await accessCheck;
    await route.fulfill({ json: dashboard });
  });
  const rows = Array.from({ length: 50 }, (_, index) => ({
    ...activity,
    id: index + 1,
    action: 'card.updated.priority',
    description:
      index === 0
        ? "Changed priority of card 'Launch checklist' from 'medium' to 'high'."
        : index === 1
          ? "Changed the priority of card 'API migration' from 'medium' to 'high'."
          : `Event ${index + 1}`,
    field_name: 'priority',
    old_value: 'medium',
    new_value: 'high',
  }));
  let failLoadMore = true;
  await page.route('**/api/boards/21/activities/**', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect([...params.keys()].sort()).toEqual(['limit', 'offset']);
    requested.push([params.get('limit'), params.get('offset')]);
    if (params.get('offset') === '0') {
      await initialPage;
      return route.fulfill({ json: { count: 52, limit: 50, offset: 0, results: rows } });
    }
    if (failLoadMore) {
      failLoadMore = false;
      return route.fulfill({ status: 503, json: { detail: 'Unavailable' } });
    }
    return route.fulfill({
      json: {
        count: 52,
        limit: 50,
        offset: 50,
        results: [
          rows.at(-1),
          {
            id: 51,
            action: 'deleted',
            actor_id: 5,
            actor_display_name: null,
            board_id: 21,
            created_at: '2026-11-13T10:00:00Z',
          },
        ],
      },
    });
  });
  try {
    await page.goto('/boards/21/logs?sprint=8&lang=en');
    await expect(page).toHaveURL('/login?returnTo=%2Fboards%2F21%2Flogs%3Fsprint%3D8%26lang%3Den');
    expect(state.requests).toEqual(['/api/accounts/refresh/']);
    await loginToCatalog(page, '/boards/21/logs?sprint=8&lang=en');
    await expect(page.getByText('Checking board access…')).toBeVisible();
    expect(requested).toEqual([]);
    releaseAccess();
    await expect(page.getByText('Loading activity…')).toBeVisible();
    releaseInitialPage();
    await expect(page.getByText('All board activity')).toBeVisible();
    const timeline = page.getByRole('region', { name: 'Activity timeline' });
    const priorityRow = timeline.getByRole('listitem').filter({ hasText: 'Launch checklist' });
    await expect(priorityRow.getByText('updated a task', { exact: true })).toBeVisible();
    await expect(priorityRow.getByText('Priority', { exact: true })).toBeVisible();
    await expect(priorityRow.getByText('high', { exact: true })).toBeVisible();
    await expect(priorityRow).not.toContainText('Changed priority');
    const message = page.getByText(
      "Changed the priority of card 'API migration' from 'medium' to 'high'.",
      { exact: true },
    );
    await expect(message).toBeVisible();
    await expect(message).toHaveCSS('font-size', '16.1px');
    const updatedRow = timeline.getByRole('listitem').filter({ has: message });
    await expect(updatedRow).not.toContainText('updated a task');
    await expect(updatedRow.locator('time')).toHaveCSS('font-size', '13.8px');
    await expect(timeline).not.toContainText('card.updated.priority');
    await expect(timeline.getByRole('listitem')).toHaveCount(50);
    await expect(timeline.getByRole('heading', { name: 'November 14, 2026' })).toBeVisible();
    const more = timeline.getByRole('button', { name: 'Load more' });
    await more.click();
    await expect(timeline.getByRole('alert')).toContainText('Activity could not be loaded');
    await expect(more).toHaveCount(0);
    await timeline.getByRole('button', { name: 'Retry' }).click();
    await expect(timeline.getByRole('listitem')).toHaveCount(51);
    await expect(timeline.locator('bdi').filter({ hasText: /^Unknown actor$/ })).toBeVisible();
    await expect(timeline.getByRole('heading', { name: 'November 13, 2026' })).toBeVisible();
    await expect(more).toHaveCount(0);
    expect(requested).toEqual([
      ['50', '0'],
      ['50', '50'],
      ['50', '50'],
    ]);
    await page.reload();
    await expect(page.getByText('All board activity')).toBeVisible();
    await expect(page).toHaveURL('/boards/21/logs?sprint=8&lang=en');
    expect(requested.at(-1)).toEqual(['50', '0']);
    expect(requested).toHaveLength(4);
  } finally {
    releaseAccess();
    releaseInitialPage();
  }
});

test('mocked logs scan later pages, resolve names and restore filters and scroll after a task link', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await page.clock.setFixedTime(new Date('2026-11-14T12:00:00Z'));
  const card = { ...testCard, board_id: 21, board_list_id: 6, checklist: null };
  await page.route('**/api/boards/21/cards/', (route) => route.fulfill({ json: [card] }));
  await page.route('**/api/boards/21/lists/**', (route) =>
    route.fulfill({ json: { board: { ...testKanban.board, id: 21 }, lists: [testList] } }),
  );
  await page.route('**/api/boards/cards/10001/**', (route) =>
    route.fulfill({ json: route.request().url().endsWith('/10001/') ? card : [] }),
  );
  const offsets: number[] = [];
  const rows = Array.from({ length: 50 }, (_, i) => ({
    ...activity,
    id: i + 2,
    action: 'board.created',
    target_type: 'board',
    target_id: 21,
  }));
  let fail = true;
  await page.route('**/api/boards/21/activities/**', (route) => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset'));
    offsets.push(offset);
    if (offset && fail) {
      fail = false;
      return route.fulfill({ status: 503, json: {} });
    }
    const results = offset
      ? [
          {
            ...activity,
            actor_display_name: 'Later user',
            action: 'card.updated.assignee',
            target_type: 'card',
            target_id: 10001,
            old_value: [9999],
            new_value: [700],
            description: "Updated assignees of card 'Server task': added 700.",
          },
          { ...activity, id: 52, action: 'card.deleted', target_type: 'card', target_id: 10002 },
        ]
      : rows;
    return route.fulfill({ json: { count: 52, limit: 50, offset, results } });
  });
  await loginToCatalog(page, '/boards/21/logs?sprint=8&lang=en');
  const timeline = page.getByRole('region', { name: 'Activity timeline' });
  await expect(timeline.getByRole('listitem')).toHaveCount(50);
  const actor = page.getByLabel('Actor name');
  await actor.fill('Later');
  await expect(timeline.getByRole('alert')).toBeVisible();
  await expect(timeline.getByRole('listitem')).toHaveCount(0);
  await timeline.getByRole('button', { name: 'Retry' }).click();
  await expect(timeline.getByRole('listitem')).toHaveCount(1);
  expect(offsets).toEqual([0, 50, 50]);
  await expect(timeline).toContainText('Unassigned member');
  await expect(timeline).toContainText('Unknown member');
  await expect(timeline).not.toContainText('700');
  async function pickDate(label: string, date: string) {
    const trigger = page.getByRole('button', { name: new RegExp('^' + label + ' ·') });
    await trigger.click();
    const picker = page.getByRole('dialog', { name: label });
    await picker.getByRole('button', { name: date, exact: true }).click();
    await picker.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(trigger).toBeFocused();
  }
  await pickDate('From date', 'Sunday, November 15, 2026');
  await expect(timeline).toContainText('No matching activity');
  await pickDate('To date', 'Saturday, November 14, 2026');
  await expect(page.getByRole('alert')).toContainText('End date');
  await pickDate('From date', 'Saturday, November 14, 2026');
  await expect(timeline.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(timeline.getByText('Task unavailable')).toBeVisible();
  await page.getByLabel('Event type').click();
  await page.getByRole('option', { name: 'Assignment' }).click();
  await expect(timeline.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await actor.fill('user');
  await timeline.getByRole('link', { name: /KB-101/ }).click();
  await expect(page.getByRole('dialog', { name: 'Card details' })).toContainText('KB-101');
  await expect(page).toHaveURL(/boards\/21\?sprint=3&lang=en&task=10001/);
  await page.goBack();
  await expect(actor).toHaveValue('user');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  const board = timeline.getByRole('link').nth(25);
  await board.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const position = () =>
    page.evaluate(
      (mobile) =>
        mobile ? window.scrollY : document.getElementById('sprint-workspace')?.scrollTop,
      isMobile,
    );
  const top = await position();
  expect(top).toBeGreaterThan(200);
  await board.click();
  await expect(page).toHaveURL('/boards/21?sprint=8&lang=en');
  await page.goBack();
  await expect.poll(position).toBe(top);
});

test('activity permission revocation removes earlier private rows', async ({ page }) => {
  await installCatalogMocks(page);
  await page.route('**/api/boards/21/activities/**', (route) => {
    const offset = new URL(route.request().url()).searchParams.get('offset');
    return offset === '0'
      ? route.fulfill({ json: { count: 2, limit: 50, offset: 0, results: [activity] } })
      : route.fulfill({ status: 403, json: {} });
  });
  await loginToCatalog(page, '/boards/21/logs?sprint=3&lang=en');
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(page.getByRole('alert')).toContainText('Activity logs require');
  await expect(page.getByRole('region', { name: 'Activity timeline' })).toHaveCount(0);
});

test('mocked view-only access hides Logs and denies the direct route', async ({
  page,
  isMobile,
}) => {
  const state = await installCatalogMocks(page);
  state.boards[1] = { ...boardDetail, id: 22, owner: 2 };

  await installRetroMocks(page, state, [], 700);
  await loginToCatalog(page, '/boards/22/logs?sprint=3');
  await expect(page.getByRole('alert')).toContainText('require board owner or admin access');
  const sidebar = await workspaceSidebar(page, isMobile);
  await expect(sidebar.getByRole('link')).toHaveText([
    'Sprint Board',
    'Retrospective',
    'Burndown Chart',
  ]);
  if (isMobile) {
    await sidebar.getByRole('link', { name: 'Sprint Board', exact: true }).click();
    await expect(page).toHaveURL('/boards/22?sprint=3');
    const bar = page.getByRole('navigation', { name: 'Mobile navigation', exact: true });
    await expect(bar.getByRole('button', { name: 'Create Task', exact: true })).toBeDisabled();
    const viewOnlySidebar = await workspaceSidebar(page, isMobile);
    await expect(viewOnlySidebar.getByRole('link', { name: 'Activity Logs' })).toHaveCount(0);
    const drawer = page.getByRole('dialog', { name: 'Workspace', exact: true });
    await drawer.getByRole('button', { name: /Select sprint.*Sprint 3/ }).click();
    await drawer.getByRole('menuitemradio', { name: 'Sprint 2', exact: true }).click();
    await expect(page).toHaveURL('/boards/22?sprint=2');
    const changedSprintSidebar = await workspaceSidebar(page, isMobile);
    await changedSprintSidebar.getByRole('link', { name: 'Retrospective', exact: true }).click();
    await expect(page).toHaveURL('/boards/22/retrospective?sprint=2');
    await expect(drawer).toBeHidden();
  }
  expect(state.requests.filter((request) => request.includes('activities'))).toEqual([]);
});

test('mocked empty activity timeline keeps the board-wide label', async ({ page }) => {
  await installCatalogMocks(page);
  await page.route('**/api/boards/21/activities/**', (route) =>
    route.fulfill({
      json: { count: 0, limit: 50, offset: 0, results: [] },
    }),
  );
  await loginToCatalog(page, '/boards/21/logs?sprint=3');
  await expect(page.getByText('All board activity')).toBeVisible();
  await expect(page.getByText('No activity has been recorded on this board yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0);
});

test('Activity Logs demo exercises sample pagination, retry, empty and access states locally', async ({
  page,
  isMobile,
}) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/')) apiRequests.push(path);
  });
  await page.route('**/api/accounts/refresh/', (route) =>
    route.fulfill({ json: { detail: 'Refresh cookie is missing.' }, status: 401 }),
  );
  await page.goto('/sprint-board?mode=demo&theme=light&lang=en');
  if (isMobile) {
    const bar = page.getByRole('navigation', { name: 'Mobile navigation', exact: true });
    await expect(bar.getByRole('link')).toHaveCount(0);
    await expect(bar.getByRole('button')).toHaveText(['Sprints', 'Board', '', 'Progress', 'More']);
  }
  const sidebar = await workspaceSidebar(page, isMobile, 'Open navigation');
  await sidebar.getByRole('link', { name: 'Activity Logs' }).click();
  await expect(page).toHaveURL('/sprint-board?mode=demo&theme=light&lang=en&view=logs');
  await expect(page.getByText('Demo · Sample data')).toBeVisible();
  const timeline = page.getByRole('region', { name: 'Activity timeline' });
  await expect(timeline.getByRole('listitem')).toHaveCount(6);
  await expect(timeline.getByText('Not set')).toBeVisible();
  const completion = timeline.getByRole('listitem').filter({ hasText: 'Accessibility review' });
  await expect(completion.getByText('completed a task', { exact: true })).toBeVisible();
  await expect(completion.getByText('Incomplete', { exact: true })).toBeVisible();
  await expect(completion.getByText('Completed', { exact: true })).toBeVisible();
  await expect(completion).not.toContainText('is_completed');
  await timeline.getByRole('button', { name: 'Load more' }).click();
  await expect(timeline.getByRole('listitem')).toHaveCount(12);
  await expect(timeline.getByRole('button', { name: 'Load more' })).toHaveCount(0);

  async function show(name: string) {
    await page.getByRole('button', { name: 'Demo state', exact: true }).click();
    await page.getByRole('option', { name, exact: true }).click();
  }
  await show('Loading timeline');
  await expect(timeline.getByRole('status')).toHaveText('Loading activity…');
  await show('Initial request error');
  await expect(timeline.getByRole('alert')).toBeVisible();
  await timeline.getByRole('button', { name: 'Retry' }).click();
  await expect(timeline.getByRole('listitem')).toHaveCount(6);
  await show('Load more error');
  await timeline.getByRole('button', { name: 'Load more' }).click();
  await expect(timeline.getByRole('alert')).toBeVisible();
  await expect(timeline.getByRole('listitem')).toHaveCount(6);
  await timeline.getByRole('button', { name: 'Retry' }).click();
  await expect(timeline.getByRole('listitem')).toHaveCount(12);
  await show('Empty timeline');
  await expect(
    timeline.getByText('No activity has been recorded on this board yet.'),
  ).toBeVisible();
  await show('Restricted access');
  await expect(page.getByRole('alert')).toContainText('require board owner or admin access');
  await show('Access check error');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(timeline.getByRole('listitem')).toHaveCount(6);
  await selectHeaderSetting(page, 'theme');
  await expect(page.locator('.sprint-board')).toHaveAttribute('data-theme', 'dark');
  await selectHeaderSetting(page, 'language');
  await expect(page.getByRole('main')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'گزارش فعالیت‌ها' })).toBeVisible();
  const from = page.getByRole('button', { name: /^از تاریخ ·/ });
  await from.click();
  const calendar = page.getByRole('dialog', { name: 'از تاریخ' });
  await expect(calendar).toHaveAttribute('dir', 'rtl');
  await expect(calendar.getByRole('columnheader').first()).toHaveAccessibleName('شنبه');
  await page.keyboard.press('Escape');
  await expect(from).toBeFocused();
  const move = page.getByRole('listitem').filter({ hasText: 'بازبینی طراحی API' });
  await expect(move.getByText('وظیفه‌ای جابه‌جا کرد', { exact: true })).toBeVisible();
  const previous = await move.getByText('In review', { exact: true }).boundingBox();
  const next = await move.getByText('Done', { exact: true }).boundingBox();
  const avatar = await move.getByTitle('سارا احمدی').boundingBox();
  const timestamp = await move.locator('time').boundingBox();
  expect(previous?.x).toBeGreaterThan(next?.x ?? Number.POSITIVE_INFINITY);
  expect(avatar?.x).toBeGreaterThan(timestamp?.x ?? Number.POSITIVE_INFINITY);
  expect(apiRequests).toEqual(['/api/accounts/refresh/']);
});
