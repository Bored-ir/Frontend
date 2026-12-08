import { expect, test } from '@playwright/test';
import { installCatalogMocks, loginToCatalog, catalogNavigate } from './catalog-mocks';

test.describe('Catalog flows (deterministic mocked API; not live integration)', () => {
  test('login → Home → create workspace → All Workspaces shows the persisted result', async ({
    page,
  }) => {
    const state = await installCatalogMocks(page);
    await loginToCatalog(page);
    expect(state.requests.some((path) => /^\/api\/boards\/\d+\//.test(path))).toBe(false);
    const trigger = page.getByRole('button', { name: /Create Workspace/, exact: false }).first();
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Create Workspace', exact: true });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    const submit = dialog.getByRole('button', { name: 'Create Workspace', exact: true });
    await submit.click();
    await expect(dialog.getByText('Enter a name of 1–150 characters.')).toBeVisible();
    await expect(page).toHaveURL('/home');
    expect(state.writes).toHaveLength(0);
    await dialog.getByLabel('Workspace Name').fill('Research Lab');
    state.rejectWorkspace = true;
    await dialog.getByRole('button', { name: 'Create Workspace', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('already in use');
    await expect(dialog.getByLabel('Workspace Name')).toHaveValue('Research Lab');
    await expect(page).toHaveURL('/home');
    state.rejectWorkspace = false;
    await dialog.getByRole('button', { name: 'Create Workspace', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL('/workspaces');
    await expect(page.getByRole('heading', { name: 'Workspaces', exact: true })).toBeVisible();
    await expect(page.getByText('Workspace created', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /Research Lab/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: /Research Lab/ })).toBeVisible();
    await page.getByRole('button', { name: 'List', exact: true }).click();
    await expect(page).toHaveURL(/view=list/);
    await page.getByLabel('Search workspaces', { exact: true }).fill('Research');
    await expect(page.getByRole('link', { name: /University Projects/ })).toBeHidden();
    await expect(page.getByRole('link', { name: /Research Lab/ })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/workspaces$/);
    expect(state.writes.filter((write) => write.path === '/api/boards/workspaces/')).toHaveLength(
      2,
    );
  });
  test('login → workspace → create board → actual board destination and refreshed lists', async ({
    page,
  }) => {
    const state = await installCatalogMocks(page);
    await loginToCatalog(page, '/workspaces/10');
    await expect(
      page.getByRole('heading', { name: 'University Projects', exact: true }),
    ).toBeVisible();
    await expect(page.getByText('6%', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Create Board/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Board', exact: true });
    await expect(dialog.getByLabel('WORKSPACE', { exact: true })).toHaveValue('10');
    await dialog.getByLabel('BOARD NAME', { exact: true }).fill('Research Sprint');
    await dialog.getByLabel('CATEGORY (optional)', { exact: true }).fill('Research');
    await dialog.getByRole('button', { name: 'Shield icon', exact: true }).click();
    await dialog.locator('summary').filter({ hasText: 'Sprint settings' }).click();
    await dialog.getByLabel('SPRINT DURATION (days)').fill('۲۱');
    state.rejectBoard = true;
    await dialog.getByRole('button', { name: 'Create Board', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('Only the workspace owner');
    await expect(dialog.getByLabel('BOARD NAME', { exact: true })).toHaveValue('Research Sprint');
    state.rejectBoard = false;
    await dialog.getByRole('button', { name: 'Create Board', exact: true }).click();
    await expect(page).toHaveURL(/\/boards\/23$/);
    await expect(page.getByRole('heading', { name: /^Research Sprint/ })).toBeVisible();
    await expect(page.locator('.sprint-board')).toBeVisible();
    await page.getByRole('link', { name: /Back to workspace/ }).click();
    await expect(
      page.getByRole('article').getByRole('link', { name: /Research Sprint/ }),
    ).toBeVisible();
    await catalogNavigate(page, 'My Boards');
    await expect(
      page.getByRole('article').getByRole('link', { name: /Research Sprint/ }),
    ).toBeVisible();
    const write = state.writes.filter((item) => item.path === '/api/boards/create/').at(-1);
    expect(write?.body).toEqual({
      workspace_id: 10,
      name: 'Research Sprint',
      description: '',
      category: 'Research',
      icon_id: 19,
      sprint_duration_days: 21,
    });
    await page.goBack();
    await expect(page).toHaveURL(/\/workspaces\/10$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/boards$/);
  });
  test('login → My Boards → star → starred search, results, unstar and empty state', async ({
    page,
  }) => {
    await installCatalogMocks(page);
    await loginToCatalog(page, '/boards');
    await page.getByRole('button', { name: 'Star: Software Engineering', exact: true }).click();
    await catalogNavigate(page, 'Starred Boards');
    await expect(page.getByRole('link', { name: /Software Engineering/ })).toBeVisible();
    await expect(page.getByText('Saved on this device · Not synced')).toHaveCount(0);
    await page.getByLabel('Search boards', { exact: true }).fill('nothing matches');
    await expect(
      page.getByRole('heading', { name: 'No matching boards', exact: true }),
    ).toBeVisible();
    await page.getByLabel('Search boards', { exact: true }).fill('');
    await page.getByRole('button', { name: 'Unstar: Software Engineering', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'No starred boards yet', exact: true }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Browse Boards', exact: true }).click();
    await expect(page).toHaveURL(/\/boards$/);
    expect(await page.evaluate(() => localStorage.getItem('karboard:favorites:v1:1'))).toBe('[]');
  });
  test('theme, Persian RTL, keyboard dialogs, responsive overflow and reload session restoration', async ({
    page,
  }) => {
    await installCatalogMocks(page);
    await loginToCatalog(page, '/workspaces');
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await expect(page.getByRole('heading', { name: 'Workspaces', exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Toggle theme', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Switch language to Persian', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.getByRole('button', { name: /ایجاد فضای کاری/ }).click();
    const dialog = page.getByRole('dialog', { name: 'ساخت فضای کاری', exact: true });
    await expect(dialog).toHaveAttribute('dir', 'rtl');
    await expect(dialog).toHaveAttribute('lang', 'fa');
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: 'ساخت فضای کاری', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Close dialog', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.reload();
    await expect(page.getByRole('heading', { name: 'فضاهای کاری', exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page).toHaveURL('/workspaces');
  });
  test('overview exposes partial statistics, bounded activity and archived boards honestly', async ({
    page,
  }) => {
    const state = await installCatalogMocks(page);
    state.statusFailures.push(22);
    state.activityFailures.push(22);
    const archived = state.boards[1];
    if (archived) archived.is_archived = true;
    await loginToCatalog(page, '/workspaces/10');
    await expect(page.getByText('Unavailable', { exact: true })).toHaveCount(3);
    await expect(page.getByText('Archived', { exact: true })).toBeVisible();
    await expect(
      page.getByText('Activity is incomplete. Some boards could not be loaded.'),
    ).toBeVisible();
    await expect(page.getByText('Created a card in Software Engineering')).toBeVisible();
    expect(state.requests.filter((path) => /^\/api\/boards\/\d+\/$/.test(path))).toHaveLength(0);
  });
});

test.describe('Catalog edge cases (mocked API)', () => {
  test('creating a board without a workspace offers workspace creation and resumes with its real ID', async ({
    page,
  }) => {
    const state = await installCatalogMocks(page);
    state.workspaces = [];
    state.boards = [];
    await loginToCatalog(page, '/boards');
    const boardHeader = page.locator('header').filter({
      has: page.getByRole('heading', { name: 'My Boards', exact: true }),
    });
    await boardHeader.getByRole('button', { name: 'Create Board', exact: true }).click();
    let boardDialog = page.getByRole('dialog', { name: 'Create Board', exact: true });
    await boardDialog.getByRole('button', { name: 'Create Workspace', exact: true }).click();
    const workspaceDialog = page.getByRole('dialog', { name: 'Create Workspace', exact: true });
    await workspaceDialog.getByLabel('Workspace Name', { exact: true }).fill('First Workspace');
    await workspaceDialog.getByRole('button', { name: 'Create Workspace', exact: true }).click();
    await expect(page).toHaveURL('/workspaces');
    boardDialog = page.getByRole('dialog', { name: 'Create Board', exact: true });
    await expect(boardDialog.getByLabel('WORKSPACE', { exact: true })).toHaveValue('11');
    await boardDialog.getByLabel('BOARD NAME', { exact: true }).fill('First Board');
    await boardDialog.getByRole('button', { name: 'Create Board', exact: true }).click();
    await expect(page).toHaveURL(/\/boards\/23$/);
    await expect(page.getByRole('heading', { name: /^First Board/ })).toBeVisible();
  });
  test('forbidden directory responses remain distinct from an expired session', async ({
    page,
  }) => {
    await installCatalogMocks(page);
    await page.route('**/api/boards/dashboard/**', (route) =>
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Directory access denied.' }),
      }),
    );
    await loginToCatalog(page, '/boards');
    await expect(page.getByRole('alert')).toContainText('Access denied');
    await expect(page.getByRole('heading', { name: 'My Boards', exact: true })).toBeVisible();
    await page.route('**/api/accounts/refresh/', (route) =>
      route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }),
    );
    await page.route('**/api/boards/dashboard/**', (route) =>
      route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }),
    );
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Your session has expired', exact: true }),
    ).toBeVisible();
  });
  test('unavailable saved IDs do not reveal stale names, and missing workspace IDs show 404', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('karboard:favorites:v1:1', '[999]'));
    await installCatalogMocks(page);
    await loginToCatalog(page, '/boards/starred');
    await expect(
      page.getByRole('heading', { name: 'No starred boards yet', exact: true }),
    ).toBeVisible();
    await page.evaluate(() => {
      history.pushState({}, '', '/workspaces/999');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('alert')).toContainText('Not found');
  });
});
