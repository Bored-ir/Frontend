import { expect, test, type Page } from '@playwright/test';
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

async function selectSprint(page: Page, label: string) {
  await page.getByRole('button', { name: 'Sprint', exact: true }).click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

test('mocked workspace shares sprint selection, navigation and browser history', async ({
  page,
  isMobile,
}) => {
  const state = await installCatalogMocks(page);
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
  await expect(
    page.getByText('No retrospective sample is available for this sprint.'),
  ).toBeVisible();
  await selectSprint(page, 'Sprint 08');
  await expect(page).toHaveURL('/boards/21/retrospective' + search + '8');
  await expect(page.getByRole('heading', { name: 'What went well' })).toBeVisible();
  const retroSidebar = await workspaceSidebar(page, isMobile);
  await expect(
    retroSidebar.getByRole('link', { name: 'Retrospective', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await retroSidebar.getByRole('link', { name: 'Burndown Chart', exact: true }).click();
  await expect(page).toHaveURL('/boards/21/burndown' + search + '8');
  if (isMobile) {
    await expect(page.getByRole('dialog', { name: 'Workspace', exact: true })).toBeHidden();
  }
  await expect(page.getByRole('button', { name: 'Sprint', exact: true })).toHaveText('Sprint 8');
  await selectSprint(page, 'Sprint 10');
  await expect(page).toHaveURL('/boards/21/burndown' + search + '10');
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Sprint', exact: true })).toHaveText('Sprint 8');
  await page.goForward();
  await expect(page.getByRole('button', { name: 'Sprint', exact: true })).toHaveText('Sprint 10');
  await selectSprint(page, 'Sprint 8');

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
  await expect.poll(() => statusSprints).toEqual(['3', '8']);
  expect(
    state.requests.filter((request) => /burndown|retrospective|activities/.test(request)),
  ).toEqual([]);
});

test('mocked mobile workspace links preserve sprint context, history and narrow localized labels', async ({
  page,
  isMobile,
}, testInfo) => {
  test.skip(!isMobile, 'The bottom bar is only shown on mobile.');
  await installCatalogMocks(page);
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
      await page.getByRole('button', { name: 'تغییر زبان به فارسی', exact: true }).click();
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

test('mocked integrated Retrospective preserves anonymous comments and moderation', async ({
  page,
}) => {
  const state = await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21/retrospective?sprint=9');
  await expect(page.getByText('Prototype · Sample data and local changes')).toBeVisible();
  const firstColumn = page.getByRole('region', { name: 'What went well', exact: true });
  const like = firstColumn.getByRole('button', { name: /^Like:/ }).first();
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await firstColumn.getByRole('button', { name: 'Accept', exact: true }).click();
  await expect(firstColumn.getByRole('button', { name: 'Accept', exact: true })).toHaveCount(0);
  await firstColumn.getByRole('button', { name: 'Add your comment' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Feedback content' }).fill('A local anonymous note.');
  await dialog.getByRole('checkbox', { name: 'Submit anonymously' }).check();
  await dialog.getByRole('button', { name: 'Publish' }).click();
  await expect(firstColumn.getByText('A local anonymous note.')).toBeVisible();
  await expect(firstColumn.getByRole('paragraph').filter({ hasText: /^Anonymous$/ })).toBeVisible();
  await selectSprint(page, 'Sprint 08');
  await expect(firstColumn.getByText('A local anonymous note.')).toHaveCount(0);
  await page.goBack();
  await expect(firstColumn.getByText('A local anonymous note.')).toBeVisible();
  expect(state.requests.filter((request) => request.includes('retrospective'))).toEqual([]);
});

test('mocked integrated Burndown preserves chart, member filter, daily effort and CSV', async ({
  page,
}) => {
  const state = await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21/burndown?sprint=10');
  await expect(
    page.getByRole('heading', { name: 'Sprint Burndown Chart', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Burndown Chart', exact: true })).toBeVisible();
  const heading = page.locator('.burndown-page-heading');
  await heading.getByRole('button', { name: 'Filter Member' }).click();
  await page.getByRole('option', { name: 'Sarah Chen' }).click();
  await expect(heading.getByRole('button', { name: 'Filter Member' })).toHaveText('Sarah Chen');

  const effort = page.locator('.burndown-daily-effort');
  await effort.getByRole('spinbutton', { name: 'Done', exact: true }).fill('2');
  await effort.getByRole('spinbutton', { name: 'Estimated', exact: true }).fill('3');
  await effort
    .getByRole('textbox', { name: 'Description' })
    .fill('Local contribution for sprint 10');
  await effort.getByRole('button', { name: 'Record Daily Log' }).click();
  await expect(effort.getByRole('button', { name: 'Update Daily Log' })).toBeVisible();
  await expect(
    page
      .locator('.burndown-contribution-log')
      .getByText('Local contribution for sprint 10')
      .filter({ visible: true }),
  ).toBeVisible();
  const download = page.waitForEvent('download');
  await heading.getByRole('button', { name: 'Export CSV' }).click();
  expect((await download).suggestedFilename()).toMatch(/sprint-10\.csv$/);
  await selectSprint(page, 'Sprint 8');
  await page.goBack();
  await expect(
    page
      .locator('.burndown-contribution-log')
      .getByText('Local contribution for sprint 10')
      .filter({ visible: true }),
  ).toBeVisible();
  expect(state.requests.filter((request) => request.includes('burndown'))).toEqual([]);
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

test('mocked view-only access hides Logs and denies the direct route', async ({
  page,
  isMobile,
}) => {
  const state = await installCatalogMocks(page);
  for (const board of state.boards) {
    if (board.id === 22) board.owner = 2;
  }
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
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
  await expect(page.locator('.sprint-board')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'تغییر زبان به فارسی', exact: true }).click();
  await expect(page.getByRole('main')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'گزارش فعالیت‌ها' })).toBeVisible();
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
