import { expect, test, type Page } from '@playwright/test';
import { uiKitPreviewOrigin } from './ui-kit-preview';

test.use({ baseURL: uiKitPreviewOrigin });

async function expectNoPageOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}

test('constrained sidebar heights keep navigation and account controls reachable (local preview)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const variant of ['minimal', 'layered', 'glass', 'compact', 'context']) {
    await page.goto(`/ui-kit-sidebars?variant=${variant}`);
    await page.locator('.floating-sidebar').waitFor();
    await page.locator('.studio-stage').evaluate((element) => {
      element.style.blockSize = '420px';
    });
    await page.getByRole('link', { name: 'Settings', exact: true }).focus();
    const layout = await page.locator('.floating-sidebar').evaluate((element) => {
      const navigation = element.querySelector('nav');
      const footer = element.querySelector('.floating-sidebar__footer');
      const focusedLink = element.querySelector('a:focus');
      const surface = element.querySelector('.floating-sidebar__surface');
      if (!navigation || !footer || !focusedLink || !surface)
        throw new Error('Missing sidebar controls');
      const linkBounds = focusedLink.getBoundingClientRect();
      const surfaceBounds = surface.getBoundingClientRect();
      return {
        scrolls: navigation.scrollHeight > navigation.clientHeight,
        accountContained:
          footer.getBoundingClientRect().bottom <= element.getBoundingClientRect().bottom,
        focusedLinkVisible:
          linkBounds.top >= surfaceBounds.top && linkBounds.bottom <= surfaceBounds.bottom,
      };
    });
    expect(layout).toEqual({ scrolls: true, accountContained: true, focusedLinkVisible: true });
    await page.getByRole('button', { name: 'Account menu' }).click();
    await expect(page.getByRole('menuitem', { name: 'View sample profile' })).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('all five sidebar designs preserve navigation and provide working keyboard menus (local preview)', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const refreshPath = '/api/accounts/refresh/';
  await page.route(`**${refreshPath}`, (route) =>
    route.fulfill({ json: { detail: 'Refresh cookie is missing.' }, status: 401 }),
  );
  page.on('console', (message) => {
    const expectedMissingCookie =
      message.location().url.endsWith(refreshPath) && message.text().includes('status of 401');
    if (message.type() === 'error' && !expectedMissingCookie) errors.push(message.text());
  });
  await page.goto('/ui-kit-sidebars');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Navigation, elevated.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Burndown Chart' }).click();
  for (const [variant, name] of [
    ['minimal', 'Minimal Sidebar'],
    ['layered', 'Layered Surfaces'],
    ['glass', 'Glass Sidebar'],
    ['compact', 'Compact Rail'],
    ['context', 'Workspace Context'],
  ]) {
    await page
      .getByRole('group', { name: 'Sidebar designs' })
      .getByRole('button', { name: new RegExp(name ?? '') })
      .click();
    await expect(page.locator('.floating-sidebar')).toHaveAttribute('data-variant', variant ?? '');
    await expect(page.getByRole('link', { name: 'Burndown Chart' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const workspace = page.getByRole('button', { name: 'Workspace: Core Team' });
    await workspace.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Core Team ✓' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Acme Core Engine' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(workspace).toBeFocused();
    const account = page.getByRole('button', { name: 'Account menu' });
    await account.click();
    await expect(
      page.getByRole('menuitem', { name: 'Sign out (unavailable in preview)' }),
    ).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(account).toBeFocused();
    await expectNoPageOverflow(page);
  }
  expect(errors).toEqual([]);
});

test('compact rail supports focus tooltips, expansion and profile focus return (local preview)', async ({
  page,
}) => {
  await page.goto('/ui-kit-sidebars?variant=compact');
  const rail = page.locator('.floating-sidebar');
  await expect(rail).toHaveAttribute('data-collapsed', 'true');
  const link = page.getByRole('link', { name: 'Trello Board', exact: true });
  await link.focus();
  await expect(page.getByRole('tooltip', { name: 'Trello Board' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toBeHidden();
  const toggle = page.getByRole('button', { name: 'Expand navigation' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  const collapse = page.getByRole('button', { name: 'Collapse navigation' });
  await expect(collapse).toBeFocused();
  await expect(rail).toHaveAttribute('data-collapsed', 'false');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Expand navigation' })).toBeFocused();
  await expect(rail).toHaveAttribute('data-collapsed', 'true');
  const account = page.getByRole('button', { name: 'Account menu' });
  await account.click();
  await page.getByRole('menuitem', { name: 'View sample profile' }).click();
  await expect(page.getByRole('dialog', { name: 'Sample profile' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(account).toBeFocused();
});

test('workspace context, URL reload and browser history stay consistent (local preview)', async ({
  page,
}) => {
  await page.goto('/ui-kit-sidebars?variant=context&view=retro');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '8');
  await page.getByRole('button', { name: 'Workspace: Core Team' }).click();
  await page.getByRole('menuitem', { name: 'Acme Core Engine' }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '8');
  await expect(page.getByRole('link', { name: 'Retrospective', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.reload();
  await expect(page.getByRole('button', { name: 'Workspace: Acme Core Engine' })).toBeVisible();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.goBack();
  await expect(page.getByRole('link', { name: 'Retrospective', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.goForward();
  await expect(page.getByRole('link', { name: 'Settings', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('theme switching preserves sidebar state, reload/history and portaled surfaces (local preview)', async ({
  page,
}) => {
  await page.addInitScript(() => window.localStorage.setItem('tak-ray-theme', 'dark'));
  await page.goto('/ui-kit-sidebars');
  const toggle = page.getByRole('button', { name: 'Light mode' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page).toHaveURL(/theme=light/);
  await page.getByRole('link', { name: 'Retrospective', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dark mode' })).toBeVisible();
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goBack();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('link', { name: 'Retrospective', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('button', { name: 'Account menu' }).click();
  await expect(page.getByRole('menu')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.getByRole('menuitem', { name: 'View sample profile' }).click();
  const dialog = page.getByRole('dialog', { name: 'Sample profile' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(':scope > div')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.localStorage.getItem('tak-ray-theme'))).toBe('dark');
});

for (const theme of ['light', 'dark']) {
  test(`all surfaces fit mobile, tablet and desktop with Persian RTL and ${theme} portaled menus (local preview)`, async ({
    page,
  }) => {
    for (const width of [320, 393, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const variant of ['minimal', 'layered', 'glass', 'compact', 'context']) {
        await page.goto(`/ui-kit-sidebars?variant=${variant}&direction=rtl&theme=${theme}`);
        const sidebar = page.locator('.floating-sidebar');
        await expect(sidebar).toBeVisible();
        await expect(sidebar).toHaveCSS(
          'color',
          theme === 'light' ? 'rgb(51, 43, 39)' : 'rgb(247, 242, 240)',
        );
        await expect(page.locator('.preview-workspace')).toHaveAttribute('lang', 'fa');
        await expect(page.getByRole('link', { name: 'برد ترلو', exact: true })).toHaveAttribute(
          'aria-current',
          'page',
        );
        await expectNoPageOverflow(page);
        const bounds = await sidebar.boundingBox();
        expect(bounds?.x).toBeGreaterThanOrEqual(0);
        expect((bounds?.x ?? Infinity) + (bounds?.width ?? Infinity)).toBeLessThanOrEqual(width);
        await page.getByRole('button', { name: 'فضای کاری: Core Team' }).click();
        const menu = page.getByRole('menu');
        await expect(menu).toBeVisible();
        await expect(menu).toHaveCSS('direction', 'rtl');
        await expect(menu).toHaveCSS(
          'background-color',
          theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(30, 34, 48)',
        );
        await page.keyboard.press('Escape');
      }
    }
    await page.getByRole('button', { name: 'Mobile', exact: true }).click();
    await expect(page.locator('.sidebar-canvas')).toBeHidden();
    await expect(page.locator('.studio-stage')).toHaveCSS('max-inline-size', '390px');
  });
}
