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

test('mocked JWT login opens home without persisting credentials', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installCatalogMocks(page);
  await loginToCatalog(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Test Member');
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => /token|refresh|access/.test(key)),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});

test('mocked login returns to the board chooser and keyboard/history navigation retains its session', async ({
  page,
}) => {
  const headers: Array<string | undefined> = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/accounts/login/', (route) =>
    route.fulfill({ json: { access: 'synthetic-access', refresh: 'synthetic-refresh' } }),
  );
  await page.route('**/api/accounts/profile/', (route) => route.fulfill({ json: profile }));
  const board = { ...testBoard, background_color: undefined };
  const responses = new Map<string, unknown>([
    ['/api/boards/', [board]],
    ['/api/boards/42/', board],
    ['/api/boards/42/members/', testMembers],
    ['/api/boards/42/card-labels/', []],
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
  expect(headers.every((header) => header === 'Bearer synthetic-access')).toBe(true);
  expect(errors).toEqual([]);
});

test('mocked failed login preserves input without issuing protected requests', async ({ page }) => {
  let protectedRequests = 0;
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
