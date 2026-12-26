import { expect, test, type Locator } from '@playwright/test';

import { catalogNavigate, installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { selectHeaderSetting } from './header-settings';

async function readSidebar(sidebar: Locator) {
  await expect(sidebar).toBeVisible();
  return sidebar.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      x,
      y,
      width,
      height,
      background: style.backgroundColor,
      border: style.borderInlineEnd,
      radius: style.borderRadius,
      shadow: style.boxShadow,
    };
  });
}

test('All Workspaces fits the compact desktop sidebar and mobile navigation', async ({
  page,
  isMobile,
}) => {
  await page.setViewportSize({ width: isMobile ? 360 : 768, height: 800 });
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces');
  if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
  const switcher = page.getByRole('button', { name: 'Workspace: All Workspaces' });
  await expect(switcher).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const name = switcher.getByText('All Workspaces', { exact: true });
  expect(await name.evaluate((element) => element.getClientRects().length)).toBe(1);
  await switcher.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'All Workspaces' })).toBeFocused();
});

test('mocked workspace navigation uses the Board sidebar geometry and keeps its mobile menu', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces/10');
  const workspaceSidebar = page.locator('.catalog-shell-sidebar > aside');
  const sizes = [768, 1100, 1440];
  const shells = [];

  if (isMobile) {
    await expect(workspaceSidebar).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
  } else {
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 800 });
      const shell = await readSidebar(workspaceSidebar);
      expect(shell).toMatchObject({ x: 0, y: 0, height: 800, radius: '0px' });
      shells.push(shell);
    }
    await expect(
      workspaceSidebar.getByRole('link', { name: 'Workspaces', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
  }

  await catalogNavigate(page, 'Workspaces');
  await expect(page).toHaveURL('/workspaces');
  await page.getByRole('link', { name: /University Projects/ }).click();
  await expect(page).toHaveURL('/workspaces/10');
  await page
    .getByRole('link', { name: /Software Engineering/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: /^Software Engineering/ })).toBeVisible();

  if (!isMobile) {
    const boardSidebar = page.locator('.sprint-navigation-slot > aside');
    for (const [index, width] of sizes.entries()) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => readSidebar(boardSidebar)).toEqual(shells[index]);
    }
  }
  await page.getByRole('link', { name: /Back to workspace/ }).click();
  await expect(page).toHaveURL('/workspaces/10');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('mocked Board and Workspace keep header controls in place in both directions', async ({
  page,
  isMobile,
}) => {
  const header = page.locator('.app-header');
  await page.setViewportSize({ width: isMobile ? 390 : 1440, height: 850 });
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces/10');

  for (const language of ['en', 'fa']) {
    const fa = language === 'fa';
    const languageButton = fa ? 'تغییر زبان به انگلیسی' : 'Switch language to Persian';
    const themeButton = fa ? 'تغییر تم' : 'Toggle theme';
    const notificationButton = fa ? 'اعلان‌ها' : 'Notifications';
    const accountButton = fa ? 'منوی حساب کاربری' : 'Account menu';
    const controls = isMobile
      ? [notificationButton, accountButton]
      : [themeButton, languageButton, notificationButton, accountButton];
    const positions = async () =>
      Promise.all(
        controls.map((name) => header.getByRole('button', { name, exact: true }).boundingBox()),
      );

    if (fa) await selectHeaderSetting(page, 'language');
    await expect(
      header.getByRole('button', { name: notificationButton, exact: true }),
    ).toBeVisible();
    const workspacePositions = await positions();
    await page
      .getByRole('link', { name: /Software Engineering/ })
      .first()
      .click();
    await expect(page.locator('.sprint-topbar')).toBeVisible();
    const headerControlOffset = (fa ? 1 : -1) * (isMobile ? 8 : 4);
    await expect
      .poll(positions)
      .toEqual(
        workspacePositions.map((position) =>
          position ? { ...position, x: position.x + headerControlOffset } : null,
        ),
      );
    if (isMobile) {
      await expect(header.getByRole('button', { name: themeButton, exact: true })).toBeHidden();
      await header.getByRole('button', { name: accountButton, exact: true }).click();
      await expect(page.getByRole('menuitem', { name: languageButton, exact: true })).toBeVisible();
      await expect(
        page.getByRole('menuitem', { name: fa ? 'حالت تیره' : 'Dark mode' }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
    } else {
      const create = await header
        .getByRole('button', { name: fa ? 'ایجاد وظیفه' : 'Create Task' })
        .boundingBox();
      const theme = await header
        .getByRole('button', { name: themeButton, exact: true })
        .boundingBox();
      expect(create).not.toBeNull();
      expect(theme).not.toBeNull();
      if (create && theme) {
        if (fa) expect(theme.x + theme.width).toBeLessThan(create.x);
        else expect(create.x + create.width).toBeLessThan(theme.x);
      }
      await header.getByRole('button', { name: accountButton, exact: true }).click();
      const menu = page.getByRole('menu', { name: accountButton, exact: true });
      await expect(menu).toBeVisible();
      await expect(
        menu.getByRole('menuitem', { name: /^(Dark mode|Light mode|حالت تیره|حالت روشن)$/ }),
      ).toHaveCount(0);
      await page.keyboard.press('Escape');
    }
    await page
      .getByRole('link', {
        name: fa ? 'بازگشت به فضای کاری' : 'Back to workspace',
        exact: true,
      })
      .click();
    await expect(page).toHaveURL('/workspaces/10');
  }
});

for (const theme of ['light', 'dark']) {
  test(`mocked refresh keeps the ${theme} loading screen through session restoration`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme === 'light' ? 'dark' : 'light' });
    await page.addInitScript((value) => localStorage.setItem('tak-ray-theme', value), theme);
    await installCatalogMocks(page);
    await loginToCatalog(page, '/workspaces/10');
    await expect(
      page.getByRole('heading', { name: 'University Projects', exact: true }),
    ).toBeVisible();

    const entry = Promise.withResolvers<void>();
    const shell = Promise.withResolvers<void>();
    const refresh = Promise.withResolvers<void>();
    await page.route('**/assets/index-*.js', async (route) => {
      await entry.promise;
      await route.fallback();
    });
    await page.route('**/assets/CatalogApp-*.js', async (route) => {
      await shell.promise;
      await route.fallback();
    });
    await page.route('**/api/accounts/refresh/', async (route) => {
      await refresh.promise;
      await route.fallback();
    });

    try {
      await page.reload({ waitUntil: 'commit' });
      const root = page.locator('html');
      const expectedBackground = theme === 'light' ? 'rgb(250, 246, 241)' : 'rgb(21, 24, 33)';
      await expect(root).toHaveAttribute('data-theme', theme);
      await expect(root).toHaveCSS('background-color', expectedBackground);
      entry.resolve();

      const loading = page.getByRole('status').filter({ hasText: 'Loading KarBoard…' });
      await expect(loading).toBeVisible();
      const centerOffset = await loading.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return Math.hypot(x + width / 2 - innerWidth / 2, y + height / 2 - innerHeight / 2);
      });
      expect(centerOffset).toBeLessThan(1);
      await expect(loading.locator('..')).toHaveAttribute('data-theme', theme);

      const shellResponse = page.waitForResponse((response) =>
        response.url().includes('/assets/CatalogApp-'),
      );
      shell.resolve();
      await shellResponse;
      await expect(loading).toBeVisible();
      await expect(page.getByText('Checking your session…')).toHaveCount(0);
      await expect(page.getByText('Loading…', { exact: true })).toHaveCount(0);
      refresh.resolve();
      await expect(page).toHaveURL('/workspaces/10');
      await expect(
        page.getByRole('heading', { name: 'University Projects', exact: true }),
      ).toBeVisible();
      await expect(loading).toBeHidden();
    } finally {
      entry.resolve();
      shell.resolve();
      refresh.resolve();
    }
  });
}

test('mocked Create Board reveals Sprint Settings in its scrollable body and keeps focus', async ({
  page,
  isMobile,
}) => {
  await page.setViewportSize(isMobile ? { width: 360, height: 568 } : { width: 1024, height: 640 });
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces/10');
  await page.getByRole('button', { name: 'Create Board', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Create Board', exact: true });
  const settings = dialog.locator('summary').filter({ hasText: 'Sprint settings' });
  const field = dialog.getByLabel('SPRINT DURATION (days)');
  const submit = dialog.getByRole('button', { name: 'Create Board', exact: true });
  const header = dialog.getByRole('heading', { name: 'Create Board', exact: true });
  const body = dialog.locator('.create-board-modal-body');
  await expect(settings).toHaveCSS('font-weight', '600');
  await expect(field).toBeHidden();
  await settings.scrollIntoViewIfNeeded();
  await settings.focus();
  const before = await body.evaluate((element) => element.scrollTop);
  await page.keyboard.press('Enter');
  await expect(dialog.locator('details')).toHaveAttribute('open', '');
  await expect(field).toBeInViewport({ ratio: 1 });
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(before);
  await expect(settings).toBeFocused();
  await expect(header).toBeInViewport({ ratio: 1 });
  await expect(submit).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await field.fill('۲۱');
  await expect(field).toHaveValue('۲۱');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await expect(field).toBeHidden();
  await expect(settings).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toBeInViewport({ ratio: 1 });
  await expect(field).toHaveValue('۲۱');
});

test('mocked Board account retains profile and sign-out while production UI kit URLs are unavailable', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21');
  if (isMobile) {
    await page
      .getByRole('navigation', { name: 'Mobile navigation' })
      .getByRole('button', { name: 'More', exact: true })
      .click();
  }
  await page
    .locator('.sprint-sidebar')
    .getByRole('button', { name: 'Profile menu', exact: true })
    .click();
  const menu = page.getByRole('menu', { name: 'Profile menu', exact: true });
  // Menu icons are ligature glyphs, so match the label inside the row text.
  await expect(menu.getByRole('menuitem')).toHaveText([/View profile/, /Log out/]);
  await expect(menu.getByRole('menuitem', { name: 'Log out' })).toBeEnabled();
  await menu.getByRole('menuitem', { name: 'View profile' }).click();
  await expect(page.getByRole('dialog', { name: 'Your profile', exact: true })).toBeVisible();

  for (const route of ['/ui-kit', '/ui-kit-glass', '/ui-kit-header', '/ui-kit-sidebars']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: '/login', exact: true })).toBeVisible();
    await expect(page.locator('a[href^="/ui-kit"]')).toHaveCount(0);
  }
});

test('mocked catalog and creation dialogs omit redundant English and Persian copy', async ({
  page,
}) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/workspaces');
  for (const fa of [false, true]) {
    if (fa) await selectHeaderSetting(page, 'language');
    const main = page.getByRole('main');
    await expect(
      main.getByRole('heading', { name: fa ? 'فضاهای کاری' : 'Workspaces' }),
    ).toBeVisible();
    await expect(
      main.getByText(
        fa
          ? 'پروژه‌ها را سازمان‌دهی کنید و فضای کاری خود را بیابید.'
          : 'Organize your projects. Find a workspace and keep things moving.',
      ),
    ).toHaveCount(0);
    const create = fa ? 'ایجاد فضای کاری' : 'Create Workspace';
    await main.getByRole('button', { name: create }).click();
    const workspace = page.getByRole('dialog');
    await expect(workspace.getByLabel(fa ? 'نام فضای کاری' : 'Workspace Name')).toBeVisible();
    await expect(
      workspace.getByText(
        fa ? 'بوردهایتان را در یک جا جمع کنید.' : 'Bring your boards together in one place.',
      ),
    ).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(workspace).toBeHidden();

    for (const [route, title, removed] of [
      [
        '/boards',
        fa ? 'بردهای من' : 'My Boards',
        fa
          ? 'همهٔ بردهای در دسترس، به تفکیک فضای کاری.'
          : 'Every board you can access, organized by workspace.',
      ],
      [
        '/boards/starred',
        fa ? 'بردهای ستاره‌دار' : 'Starred Boards',
        fa ? 'بردهای محبوب شما در دسترس‌اند.' : 'Your favorite boards, one click away.',
      ],
      ['/workspaces/10', 'University Projects', ''],
      [
        '/notifications',
        fa ? 'اعلان‌ها' : 'Notifications',
        fa
          ? 'از وضعیت بردها و کارت‌های خود باخبر بمانید.'
          : 'Stay up to date with your boards and tasks.',
      ],
    ] as const) {
      await page.evaluate((to) => {
        history.pushState({}, '', to);
        dispatchEvent(new PopStateEvent('popstate'));
      }, route);
      await expect(main.getByRole('heading', { name: title, exact: true })).toBeVisible();
      if (removed) await expect(main.getByText(removed, { exact: true })).toHaveCount(0);
      const notice = fa
        ? /ذخیره (در این دستگاه|فقط در این نشست) · بدون همگام‌سازی/
        : /Saved (on this device|for this session only) · Not synced/;
      await expect(main.getByText(notice)).toHaveCount(0);
    }
    await page.evaluate(() => {
      history.pushState({}, '', '/workspaces');
      dispatchEvent(new PopStateEvent('popstate'));
    });
  }
});
