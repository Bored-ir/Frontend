import { selectHeaderSetting } from './header-settings';
import { expect, test, type Page } from '@playwright/test';
import { testKanban, testList } from '../../src/features/boards/api/board-test-fixtures';
import { boardDetail } from '../fixtures/catalog';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { workspaceSprintPicker } from './sprint-selector';

async function go(page: Page, name: string) {
  const link = page.locator('.sprint-sidebar').getByRole('link', { name, exact: true });
  if (!(await link.isVisible())) await page.locator('.sprint-navigation-toggle').click();
  await link.click();
}

test('mocked Information deep links, reload, sprint history and board-wide activity', async ({
  page,
}) => {
  const state = await installCatalogMocks(page);
  const path = '/boards/21/info?lang=en&sprint=2&theme=dark';
  await page.goto(path);
  await expect(page).toHaveURL('/login?returnTo=' + encodeURIComponent(path));
  await loginToCatalog(page, path);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Board information' })).toBeVisible();
  await expect(main.getByText(boardDetail.description, { exact: true })).toBeVisible();
  await expect(main.getByText('Historical sprint')).toBeVisible();
  expect(state.requests).not.toContain('/api/boards/21/lists/');
  await expect(page.locator('meta[name=robots]').first()).toHaveAttribute('content', /noindex/);
  await page.reload();
  await expect(main.getByText('Historical sprint')).toBeVisible();
  await page.getByRole('button', { name: 'Previous sprint' }).click();
  await expect(page.getByRole('button', { name: 'Previous sprint' })).toBeDisabled();
  await expect(page).toHaveURL(path.replace('sprint=2', 'sprint=1'));
  await workspaceSprintPicker(page).click();
  await page.getByRole('button', { name: 'Return to current sprint' }).click();
  await expect(page.getByRole('button', { name: 'Next sprint' })).toBeDisabled();
  await page.goBack();
  await expect(workspaceSprintPicker(page)).toContainText('Sprint 1');
  await page.goForward();
  await expect(workspaceSprintPicker(page)).toContainText('Sprint 3');
  await go(page, 'Activity Logs');
  await expect(page.getByText('All board activity')).toBeVisible();
  await page.getByRole('button', { name: 'Previous sprint' }).click();
  await expect(page).toHaveURL(path.replace('/info', '/logs'));
  await expect(page.getByText('All board activity')).toBeVisible();
  await go(page, 'Information');
  await expect(page).toHaveURL(path);
});

test('mocked denied Information does not render private content', async ({ page }) => {
  await installCatalogMocks(page);
  await page.route('**/api/boards/21/', (route) => route.fulfill({ status: 403, json: {} }));
  await loginToCatalog(page, '/boards/21/info?lang=en');
  await expect(page.getByRole('alert')).toContainText('permission');
  await expect(page.getByText(boardDetail.description)).toHaveCount(0);
  await expect(page.locator('.sprint-picker')).toHaveCount(0);
});

test('mocked compact board preserves search, sort and list offset through Information', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await page.route('**/api/boards/21/lists/**', (route) =>
    route.fulfill({
      json: {
        board: { ...testKanban.board, id: 21, name: boardDetail.name },
        lists: Array.from({ length: 9 }, (_, i) => ({
          ...testList,
          id: i + 1,
          position: i + 1,
          name: 'List ' + i,
          cards: [],
        })),
      },
    }),
  );
  await loginToCatalog(page, '/boards/21?lang=en&sprint=3');
  const heading = page.locator('.sprint-board-heading');
  await expect(heading).toBeVisible();
  expect(await heading.evaluate((el) => el.clientHeight)).toBeLessThan(isMobile ? 300 : 155);
  await expect(heading).not.toContainText(boardDetail.description);
  if (isMobile) await page.getByRole('button', { name: 'Toggle search' }).click();
  const search = page.getByRole('searchbox');
  const filtered = page.waitForResponse(
    (r) => new URL(r.url()).searchParams.get('search') === 'testing',
  );
  await search.fill('testing');
  await filtered;
  await heading.getByRole('button', { name: 'Sort tasks' }).click();
  await page.getByRole('menuitemradio', { name: 'Title', exact: true }).click();
  const columns = page.locator('.sprint-columns');
  if (!isMobile) {
    await page.locator('.sprint-navigation-close').click();
    await expect(page.locator('.sprint-sidebar')).toHaveAttribute('data-collapsed', 'true');
    await columns.evaluate((node) => {
      node.scrollLeft = 175;
    });
    await expect.poll(() => columns.evaluate((node) => node.scrollLeft)).toBe(175);
  }
  await go(page, 'Information');
  await expect(columns).toHaveCount(0);
  if (!isMobile)
    await expect(page.locator('.sprint-sidebar')).toHaveAttribute('data-collapsed', 'true');
  await go(page, 'Sprint Board');
  await expect(search).toHaveValue('testing');
  await expect(heading).toContainText('Sort: Title');
  if (!isMobile) await expect.poll(() => columns.evaluate((node) => node.scrollLeft)).toBe(175);
});

test('mocked open portal and workspace text follow all six live root palettes', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  if (isMobile) await page.setViewportSize({ width: 320, height: 760 });
  await loginToCatalog(page, '/boards/21?lang=en&sprint=3');
  for (const surface of ['.sprint-heading-copy strong', '#sprint-workspace h1']) {
    if (surface.includes('h1')) await go(page, 'Information');
    await expect(page.locator(surface)).toBeVisible();
    const picker = workspaceSprintPicker(page);
    await picker.click();
    const selected = page.locator('.sprint-options [aria-pressed=true]');
    const colors = new Set<string>();
    for (const profileTheme of ['theme_1', 'theme_2', 'theme_3']) {
      for (const theme of ['light', 'dark']) {
        const expected = await page.evaluate(
          ({ profileTheme, theme }) => {
            const root = document.documentElement;
            root.dataset.profileTheme = profileTheme;
            root.dataset.theme = theme;
            const probe = document.createElement('span');
            probe.style.color = 'var(--kb-primary-foreground)';
            document.body.append(probe);
            const result = getComputedStyle(probe).color;
            probe.remove();
            return result;
          },
          { profileTheme, theme },
        );
        colors.add(expected);
        await expect(selected).toHaveCSS('color', expected);
        await expect(page.locator(surface)).toHaveCSS('color', expected);
        await expect(picker).toHaveAttribute('aria-expanded', 'true');
      }
    }
    expect(colors.size).toBe(6);
    await page.keyboard.press('Escape');
    await expect(picker).toBeFocused();
  }
});

test('mocked selector stays at physical left in both directions and rejects future links', async ({
  page,
  isMobile,
}) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21/info?sprint=3&lang=en');
  for (const lang of ['fa', 'en']) {
    await page.goto('/boards/21/info?sprint=99&lang=' + lang + '&task=101');
    await expect(page).toHaveURL('/boards/21/info?sprint=3&lang=' + lang);
    const picker = page.locator('.sprint-picker');
    await expect(picker).toHaveCSS('direction', lang === 'fa' ? 'rtl' : 'ltr');
    const left = () => picker.evaluate((el) => el.getBoundingClientRect().left);
    await expect.poll(left).toBeLessThan(45);
    if (!isMobile) {
      const before = await left();
      await page.locator('.sprint-navigation-close').click();
      await expect(page.locator('.sprint-sidebar')).toHaveAttribute('data-collapsed', 'true');
      expect(await left()).toBeCloseTo(before);
    }
  }
});

test('mocked profile changes survive navigation and refresh with an explicit mode', async ({
  page,
}) => {
  await installCatalogMocks(page);
  await loginToCatalog(page, '/boards/21?lang=en&theme=light&sprint=3');
  const root = page.locator('html');
  const account = page
    .locator('.sprint-topbar')
    .getByRole('button', { name: 'Account menu', exact: true });
  await account.click();
  await page.getByRole('menuitem', { name: 'Change theme', exact: true }).click();
  await page.getByRole('menuitemradio', { name: 'Cosmic Blue', exact: true }).click();
  await expect(root).toHaveAttribute('data-profile-theme', 'theme_2');
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith('/profile/template/') &&
      r.request().method() === 'PATCH' &&
      r.request().postData()?.includes('dark') === true,
  );
  await selectHeaderSetting(page, 'theme');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await saved;
  await go(page, 'Information');
  await expect(page).toHaveURL('/boards/21/info?lang=en&theme=dark&sprint=3');
  await page.reload();
  await expect(root).toHaveAttribute('data-profile-theme', 'theme_2');
  await expect(root).toHaveAttribute('data-theme', 'dark');
});
