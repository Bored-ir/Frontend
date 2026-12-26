import { expect, test } from '@playwright/test';
import { selectHeaderSetting } from './header-settings';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { boardDetail } from '../fixtures/catalog';
import { testCard, testKanban, testList } from '../../src/features/boards/api/board-test-fixtures';
import type { Notification } from '../../src/features/notification/types/notification-types';

test('mocked sprint board opens notifications and shares read state with the notification center', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  const notice: Notification = {
    id: 41,
    notification_type: 'general',
    title: 'Sprint update',
    message: 'The sprint review is ready.',
    board_id: null,
    board_name: null,
    invitation_id: null,
    card_id: null,
    card_title: null,
    actor_id: null,
    actor_name: null,
    created_at: '2026-11-27T12:00:00Z',
    read_at: null,
  };
  const invitation: Notification = {
    ...notice,
    id: 42,
    invitation_id: 7,
    notification_type: 'board_invitation',
    message: 'You have been invited to Database Systems.',
  };
  await page.route('**/api/boards/notifications/', (route) => {
    expect(route.request().headers().authorization).toMatch(/^Bearer synthetic\./);
    return route.fulfill({ json: [notice, invitation] });
  });
  for (const item of [notice, invitation]) {
    await page.route(`**/api/boards/notifications/${item.id}/read/`, (route) => {
      expect(route.request().method()).toBe('POST');
      item.read_at = '2026-11-27T12:10:00Z';
      return route.fulfill({ status: 204 });
    });
  }
  await page.route('**/api/boards/invitations/7/accept/', (route) => {
    expect(route.request().method()).toBe('POST');
    return route.fulfill({ status: 204 });
  });
  await loginToCatalog(page, '/boards/21');
  if (isMobile) await selectHeaderSetting(page, 'language');
  const label = isMobile ? 'اعلان‌ها' : 'Notifications';
  const bell = page.locator('.sprint-topbar').getByRole('button', { name: label, exact: true });
  await expect(bell).toHaveAccessibleDescription(isMobile ? '2 خوانده‌نشده' : '2 unread');
  const popup = page.getByRole('dialog', { name: label, exact: true });
  if (isMobile) {
    await bell.click();
    await expect(popup).toHaveCSS('direction', 'rtl');
  } else {
    await bell.press('Enter');
    await expect(popup.getByRole('button', { name: /The sprint review is ready/ })).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(
      popup.getByRole('button', { name: 'Accept invitation', exact: true }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
    await expect(bell).toBeFocused();
    await bell.click();
  }
  await popup.getByRole('button', { name: /The sprint review is ready/ }).click();
  await expect(bell).toHaveAccessibleDescription(isMobile ? '1 خوانده‌نشده' : '1 unread');
  await popup
    .getByRole('button', {
      name: isMobile ? 'پذیرش دعوت' : 'Accept invitation',
      exact: true,
    })
    .click();
  await expect(
    page.getByText(isMobile ? 'دعوت‌نامه پذیرفته شد' : 'Invitation accepted', { exact: true }),
  ).toBeVisible();
  await expect(
    popup.getByText(isMobile ? 'اعلان جدیدی ندارید.' : "You're all caught up!"),
  ).toBeVisible();
  await popup
    .getByRole('button', { name: isMobile ? 'مشاهده همه اعلان‌ها' : 'View all notifications' })
    .click();
  await expect(page).toHaveURL('/notifications');
  await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
  await expect(page.getByText(notice.message)).toBeVisible();
  await expect(
    page.getByText(isMobile ? '0 خوانده‌نشده' : '0 unread', { exact: true }),
  ).toBeVisible();
});

test('mocked workspace board card opens its Sprint Board and lists directly', async ({ page }) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces');
  await page.getByRole('link', { name: /University Projects/ }).click();
  await expect(page).toHaveURL('/workspaces/10');
  await page.route('**/api/boards/21/lists/', (route) =>
    route.fulfill({
      json: {
        board: { ...testKanban.board, id: 21, name: boardDetail.name },
        lists: [testList],
      },
    }),
  );
  const tile = page.getByRole('article').filter({
    has: page.getByRole('link', { name: /Software Engineering/ }),
  });
  await tile.click({ position: { x: 4, y: 4 } });
  await expect(page).toHaveURL('/boards/21?sprint=3');
  await expect(page.getByRole('heading', { name: /^Software Engineering/ })).toBeVisible();
  if (test.info().project.use.isMobile)
    await page.getByRole('button', { name: 'Sprint details' }).click();
  await expect(page.getByRole('region', { name: 'Sprint statistics' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Server task', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to workspace', exact: true }).click();
  await expect(page).toHaveURL('/workspaces/10');
});

test('mocked direct board URL keeps its ID through login and opens Kanban', async ({ page }) => {
  const state = await installCatalogMocks(page);
  state.boards[0] = { ...boardDetail, id: 4 };
  await page.goto('/boards/4');
  await expect(page).toHaveURL('/login?returnTo=%2Fboards%2F4');
  expect(state.requests).toEqual(['/api/accounts/refresh/']);
  await page.getByLabel('PHONE NUMBER', { exact: true }).fill('09120000000');
  await page.getByLabel('PASSWORD', { exact: true }).fill('synthetic-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('/boards/4?sprint=3');
  await expect(page.locator('.sprint-board')).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Software Engineering/ })).toBeVisible();
  expect(state.requests).toContain('/api/boards/4/lists/');
  expect(state.requests).not.toContain('/api/boards/');
});

test('mocked directory links and history open the selected board and reset board filters', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/boards');
  await page
    .getByRole('article')
    .getByRole('link', { name: /Software Engineering/ })
    .click();
  await expect(page).toHaveURL('/boards/21?sprint=3');
  await expect(page.locator('.sprint-board')).toBeVisible();
  if (isMobile) await page.getByRole('button', { name: 'Toggle search' }).click();
  await page.getByRole('searchbox').fill('previous board filter');
  await page.goBack();
  await page
    .getByRole('article')
    .getByRole('link', { name: /Database Systems/ })
    .click();
  await expect(page).toHaveURL('/boards/22?sprint=3');
  if (isMobile) await page.getByRole('button', { name: 'Toggle search' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page.getByRole('heading', { name: /^Database Systems/ })).toBeVisible();
  await page.goBack();
  await page.goForward();
  await expect(page.getByRole('heading', { name: /^Database Systems/ })).toBeVisible();
});

test('mocked board search toggles AI, recovers from an outage, and links home', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  const requests: URLSearchParams[] = [];
  await page.route(
    (url) => url.pathname === '/api/boards/21/lists/',
    (route) => {
      const params = new URL(route.request().url()).searchParams;
      requests.push(params);
      const search = params.get('search');
      const semantic = params.get('use_embedding') === 'true';
      if (semantic && search === 'unavailable') {
        return route.fulfill({ status: 503, json: { detail: 'Unavailable' } });
      }
      const title = semantic ? 'Related card' : search ? 'Keyword result' : 'All cards';
      return route.fulfill({
        json: {
          board: { ...testKanban.board, id: 21, name: boardDetail.name },
          lists: [{ ...testList, cards: [{ ...testCard, title }] }],
        },
      });
    },
  );
  await loginToCatalog(page, '/boards/21');
  await expect(page.getByRole('button', { name: 'All cards', exact: true })).toBeVisible();
  const header = page.locator('.app-header');
  const headerHeight = () => header.evaluate((node) => node.clientHeight);
  const boardHeaderHeight = await headerHeight();
  const search = page.getByRole('searchbox');
  if (isMobile) {
    await page.getByRole('button', { name: 'Toggle search' }).click();
    await expect(search).toBeFocused();
  }
  const ai = search.locator('..').getByRole('button', { name: 'AI', exact: true });
  await expect(page).toHaveTitle(/^Sprint Board .* KarBoard$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(ai).toBeInViewport();
  await expect(ai).toHaveAttribute('aria-pressed', 'false');
  await expect(ai).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(ai).toHaveCSS('border-inline-start-width', '0px');
  await search.fill('performance');
  await expect(page.getByRole('button', { name: 'Keyword result', exact: true })).toBeVisible();
  expect(requests.at(-1)?.get('search')).toBe('performance');
  expect(requests.at(-1)?.has('use_embedding')).toBe(false);

  await ai.click();
  await expect(ai).toHaveAttribute('aria-pressed', 'true');
  await expect(ai).toHaveCSS('text-decoration-line', 'underline');
  await expect(ai).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.getByRole('button', { name: 'Related card', exact: true })).toBeVisible();
  expect(requests.at(-1)?.get('use_embedding')).toBe('true');

  await search.fill('   ');
  await expect(page.getByRole('button', { name: 'All cards', exact: true })).toBeVisible();
  await expect(ai).toHaveAttribute('aria-pressed', 'true');
  expect(requests.some((params) => params.has('use_embedding') && !params.get('search'))).toBe(
    false,
  );

  await search.fill('unavailable');
  await expect(page.getByRole('alert')).toContainText('Try again or turn off AI.');
  await ai.click();
  await expect(ai).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Keyword result', exact: true })).toBeVisible();
  expect(requests.at(-1)?.get('search')).toBe('unavailable');
  expect(requests.at(-1)?.has('use_embedding')).toBe(false);

  await page.getByRole('link', { name: 'KarBoard', exact: true }).click();
  await expect(page).toHaveURL('/home');
  await expect.poll(headerHeight).toBe(boardHeaderHeight);
});

test('mocked board path overrides legacy query IDs and demo mode', async ({ page }) => {
  const state = await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21?board=22&mode=demo');
  await expect(page.getByRole('heading', { name: /^Software Engineering/ })).toBeVisible();
  await expect(page.getByText('Demo mode · Changes are local to this session.')).toHaveCount(0);
  expect(state.requests).toContain('/api/boards/21/lists/');
  expect(state.requests).not.toContain('/api/boards/22/lists/');
});

for (const status of [403, 404]) {
  test(`mocked direct board URL shows the server's ${status} response`, async ({ page }) => {
    await installCatalogMocks(page);
    await page.route('**/api/boards/4/**', (route) =>
      route.fulfill({ status, json: { detail: 'Unavailable' } }),
    );
    await loginToCatalog(page, '/boards/4/');
    await expect(page.getByRole('alert')).toContainText(
      status === 403 ? 'You do not have permission' : 'Board not found or access denied',
    );
    await expect(page.locator('.sprint-board')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Choose a board' })).toHaveCount(0);
  });
}

test('mocked board workspace navigation, profile and logout reuse the app session and preserve the return destination', async ({
  page,
  isMobile,
}) => {
  const state = await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21?lang=en');
  await expect(page.locator('.sprint-board')).toBeVisible();
  const openNavigation = async () => {
    if (isMobile)
      await page
        .locator('.sprint-topbar')
        .getByRole('button', { name: 'Open navigation', exact: true })
        .click();
  };
  await openNavigation();
  await expect(page.locator('.sprint-sidebar')).toContainText('Test Member');
  if (isMobile) {
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Workspace', exact: true })).toBeHidden();
  }
  await page.getByRole('link', { name: 'Back to workspace', exact: true }).click();
  await expect(page).toHaveURL('/workspaces/10');
  await expect(
    page.getByRole('heading', { name: 'University Projects', exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/boards/21?lang=en&sprint=3');
  await openNavigation();
  await page
    .locator('.sprint-sidebar')
    .getByRole('button', { name: 'Profile menu', exact: true })
    .click();
  await page.getByRole('menuitem', { name: 'View profile', exact: true }).click();
  const profile = page.getByRole('dialog', { name: 'Your profile', exact: true });
  await expect(profile).toContainText('Test Member');
  await page.keyboard.press('Escape');
  await expect(profile).toBeHidden();
  await openNavigation();
  await page
    .locator('.sprint-sidebar')
    .getByRole('button', { name: 'Profile menu', exact: true })
    .click();
  await page.getByRole('menuitem', { name: 'Log out', exact: true }).click();
  await expect(page).toHaveURL('/login?returnTo=%2Fboards%2F21%3Flang%3Den%26sprint%3D3');
  expect(state.requests).toContain('/api/accounts/logout/');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.locator('.sprint-board')).toHaveCount(0);
});

test('mocked board locale survives navigation and failed logout reports local signout', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21');
  const sidebar = page.locator(isMobile ? '.sprint-navigation-drawer' : '.sprint-navigation-slot');
  const edgeOffset = (edge: 'left' | 'right') =>
    sidebar.evaluate((element, edge) => {
      const rect = element.getBoundingClientRect();
      return Math.abs(edge === 'left' ? rect.left : window.innerWidth - rect.right);
    }, edge);
  if (isMobile)
    await page
      .locator('.sprint-bottom-navigation')
      .getByRole('button', { name: 'More', exact: true })
      .click();
  await expect.poll(() => edgeOffset('left')).toBeLessThan(1);
  if (isMobile) {
    await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    await expect(sidebar).toHaveCount(0);
  }
  await selectHeaderSetting(page, 'language');
  await expect(page).toHaveURL('/boards/21?sprint=3&lang=fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.route('**/api/accounts/logout/', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Unavailable' } }),
  );
  if (isMobile)
    await page
      .locator('.sprint-topbar')
      .getByRole('button', { name: 'باز کردن ناوبری', exact: true })
      .click();
  await expect.poll(() => edgeOffset('right')).toBeLessThan(1);
  await page
    .locator('.sprint-sidebar')
    .getByRole('button', { name: 'منوی پروفایل', exact: true })
    .click();
  await page.getByRole('menuitem', { name: 'خروج', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Server logout could not be confirmed');
  await expect(page).toHaveURL(
    '/login?returnTo=%2Fboards%2F21%3Fsprint%3D3%26lang%3Dfa&logout=unconfirmed',
  );
  expect(await page.evaluate(() => localStorage.getItem('tak-ray-language'))).toBe('fa');
});
