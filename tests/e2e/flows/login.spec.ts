import { expect, test } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from '../catalog-mocks';
import { profile } from '../../fixtures/catalog';
import {
  testBoard,
  testMembers,
  testFilterOptions,
  testKanban,
  testStatus,
  testWorkspace,
} from '../../../src/features/boards/api/board-test-fixtures';

const refreshPath = '/api/accounts/refresh/';

test('mocked login keeps the access token out of storage and sets an HttpOnly cookie', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installCatalogMocks(page);
  await loginToCatalog(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Test Member');
  expect(await page.context().cookies()).toEqual(
    expect.arrayContaining([expect.objectContaining({ name: 'refresh', httpOnly: true })]),
  );
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => /token|refresh|access/.test(key)),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});

test('mocked cookie restores a protected board on reload and logout clears that cookie', async ({
  page,
  isMobile,
}) => {
  const state = await installCatalogMocks(page);
  const destination = '/boards/21?sprint=3&lang=en';
  const loginUrl = `/login?returnTo=${encodeURIComponent(destination)}`;
  const boardHeading = page.getByRole('heading', { name: /^Software Engineering/ });
  await loginToCatalog(page, destination);
  await expect(boardHeading).toBeVisible();
  const initialAccess = state.access;

  const refresh = Promise.withResolvers<void>();
  const pending = Promise.withResolvers<void>();
  await page.route(`**${refreshPath}`, async (route) => {
    pending.resolve();
    await refresh.promise;
    await route.fallback();
  });
  const sentBeforeReload = state.requests.length;
  const boardRequest = page.waitForRequest(
    (request) => new URL(request.url()).pathname === '/api/boards/21/',
  );
  await page.reload();
  try {
    await pending.promise;
    const loading = page.getByRole('status');
    await expect(loading).toHaveText('Loading board…');
    await expect(loading).toBeInViewport();
    await expect(page).toHaveURL(destination);
    expect(state.requests).toHaveLength(sentBeforeReload);
  } finally {
    refresh.resolve();
  }
  await expect(boardHeading).toBeVisible();
  await expect(page).toHaveURL(destination);
  expect(state.access).not.toBe(initialAccess);
  expect((await boardRequest).headers().authorization).toBe(`Bearer ${state.access}`);
  expect(
    state.requests.slice(sentBeforeReload).filter((path) => path === refreshPath),
  ).toHaveLength(1);

  if (isMobile)
    await page
      .locator('.sprint-topbar')
      .getByRole('button', { name: 'Open navigation', exact: true })
      .click();
  await page
    .locator('.sprint-sidebar')
    .getByRole('button', { name: 'Profile menu', exact: true })
    .click();
  await page.getByRole('menuitem', { name: 'Log out', exact: true }).click();
  await expect(page).toHaveURL(loginUrl);
  expect((await page.context().cookies()).some((cookie) => cookie.name === 'refresh')).toBe(false);

  const afterLogout = state.requests.length;
  const rejectedRefresh = page.waitForResponse(
    (response) => new URL(response.url()).pathname === refreshPath,
  );
  await page.reload();
  expect((await rejectedRefresh).status()).toBe(401);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.goto(destination);
  await expect(page).toHaveURL(loginUrl);
  expect(state.requests.slice(afterLogout)).toEqual([refreshPath, refreshPath]);
});

test('mocked concurrent protected 401s share one cookie refresh and retry with its bearer', async ({
  page,
}) => {
  const state = await installCatalogMocks(page);
  const paths = ['/api/accounts/profile/', '/api/boards/recent/'] as const;
  const attempts = new Map<string, Array<string | undefined>>();
  const bothStarted = Promise.withResolvers<void>();
  for (const path of paths) {
    await page.route(`**${path}`, async (route) => {
      const headers = attempts.get(path) ?? [];
      headers.push(route.request().headers().authorization);
      attempts.set(path, headers);
      if (headers.length > 1) return route.fallback();
      if (attempts.size === paths.length) bothStarted.resolve();
      await bothStarted.promise;
      return route.fulfill({ json: { detail: 'Access expired.' }, status: 401 });
    });
  }
  await loginToCatalog(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Test Member');
  await expect.poll(() => paths.map((path) => attempts.get(path)?.length)).toEqual([2, 2]);
  expect(state.requests.filter((path) => path === refreshPath)).toHaveLength(2);
  const originalBearer = attempts.get(paths[0])?.[0];
  expect(originalBearer).toBeTruthy();
  expect(originalBearer).not.toBe(`Bearer ${state.access}`);
  for (const headers of attempts.values())
    expect(headers).toEqual([originalBearer, `Bearer ${state.access}`]);
});

test('mocked login returns to the board chooser and keyboard/history navigation retains its session', async ({
  page,
}) => {
  const headers: Array<string | undefined> = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const state = await installCatalogMocks(page);
  await page.route('**/api/accounts/profile/', (route) => route.fulfill({ json: profile }));
  const board = { ...testBoard, background_color: undefined };
  const responses = new Map<string, unknown>([
    ['/api/boards/', [board]],
    ['/api/boards/42/', board],
    ['/api/boards/42/members/', testMembers],
    ['/api/boards/42/card-labels/', []],
    ['/api/boards/42/my-role/', { board_id: 42, role: 'admin', can_manage: true }],
    ['/api/boards/dashboard/', { total_board_count: 0, workspaces: [] }],
    ['/api/boards/notifications/', []],
    ['/api/boards/42/lists/', testKanban],
    ['/api/boards/42/filters/', { ...testFilterOptions, categories: undefined, labels: [] }],
    ['/api/boards/42/status/', testStatus],
    ['/api/boards/workspaces/7/', testWorkspace],
  ]);
  await page.route('**/api/boards/**', (route) => {
    headers.push(route.request().headers().authorization);
    const response = responses.get(new URL(route.request().url()).pathname);
    expect(response).toBeDefined();
    return route.fulfill({ json: response });
  });
  await loginToCatalog(page, '/sprint-board');
  await expect(page.getByRole('heading', { name: 'Choose a board' })).toBeVisible();
  const link = page.getByRole('link', { name: 'API board', exact: true });
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/boards/42?sprint=3');
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Label', exact: true })).toBeEnabled();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Choose a board' })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  expect(headers.length).toBeGreaterThan(1);
  expect(headers.every((header) => header === `Bearer ${state.access}`)).toBe(true);
  expect(errors).toEqual([]);
});

test('mocked failed login preserves input without issuing protected requests', async ({ page }) => {
  let protectedRequests = 0;
  await installCatalogMocks(page);
  await page.route('**/api/boards/**', (route) => {
    protectedRequests += 1;
    return route.fulfill({ status: 401, json: {} });
  });
  await page.route('**/api/accounts/login/', (route) =>
    route.fulfill({
      status: 400,
      json: { non_field_errors: ['Invalid phone number or password.'] },
    }),
  );
  await page.goto('/login');
  await page.getByLabel('PHONE NUMBER').fill('09120000000');
  await page.getByLabel('PASSWORD', { exact: true }).fill('synthetic-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByText('Invalid phone number or password.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL('/login');
  await expect(page.getByLabel('PHONE NUMBER')).toHaveValue('09120000000');
  expect(protectedRequests).toBe(0);
});
