import { expect, test, type Locator, type Page } from '@playwright/test';
import { profile } from '../fixtures/catalog';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { installBurndownMocks } from './burndown-mocks';
import { installRetroMocks } from './retrospective-mocks';
import { selectHeaderSetting } from './header-settings';

const photoPath = '/api/accounts/profile/avatar/file/';
const firstPhoto = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwjUkDAAHBAPirmD4EAAAAAElFTkSuQmCC',
  'base64',
);
const secondPhoto = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGMsC7JiYGBgYmBgYGBgAAAMfgEGEpf+IwAAAABJRU5ErkJggg==',
  'base64',
);

async function mockProfile(
  page: Page,
  session: Awaited<ReturnType<typeof installCatalogMocks>>,
  photo: Buffer | null,
  name = profile.display_name,
  bio = profile.bio,
) {
  const state = { photo, reads: 0, writes: [] as string[] };
  await page.route('**/api/accounts/profile/', (route) => {
    expect(route.request().headers().authorization).toBe(`Bearer ${session.access}`);
    return route.fulfill({
      json: {
        ...profile,
        display_name: name,
        bio,
        avatar: state.photo ? new URL(photoPath, route.request().url()).href : null,
      },
    });
  });
  await page.route(`**${photoPath}`, (route) => {
    expect(route.request().headers().authorization).toBe(`Bearer ${session.access}`);
    state.reads += 1;
    return state.photo
      ? route.fulfill({ contentType: 'image/png', body: state.photo })
      : route.fulfill({ status: 404, json: { detail: 'No photo' } });
  });
  await page.route('**/api/accounts/profile/avatar/', (route) => {
    const request = route.request();
    expect(request.headers().authorization).toBe(`Bearer ${session.access}`);
    state.writes.push(request.method());
    if (request.method() === 'DELETE') {
      expect(request.postData()).toBeNull();
      state.photo = null;
      return route.fulfill({ status: 204 });
    }
    expect(request.method()).toBe('PUT');
    const body = request.postDataBuffer();
    expect(body?.includes('name="image"')).toBe(true);
    state.photo = body?.includes(secondPhoto) ? secondPhoto : firstPhoto;
    expect(body?.includes(state.photo)).toBe(true);
    return route.fulfill({ json: { detail: 'Uploaded', filename: 'photo.png' } });
  });
  return state;
}

const headerAccount = (page: Page) => page.locator('.header-avatar-trigger:visible');

async function sidebarAccount(page: Page, layout: 'catalog' | 'sprint', isMobile: boolean) {
  const selector = layout === 'catalog' ? '.catalog-sidebar' : '.sprint-sidebar';
  const account = page.locator(`${selector}:visible .sidebar-profile`);
  if (isMobile && !(await account.isVisible())) {
    await page
      .locator(
        layout === 'catalog' ? '.catalog-shell-mobile-navigation' : '.sprint-navigation-toggle',
      )
      .click();
  }
  await expect(account).toBeVisible();
  return account;
}

async function expectPhoto(account: Locator, width: number) {
  const photo = account.locator('img');
  await expect(photo).toHaveAttribute('src', /^blob:/);
  await expect
    .poll(() => photo.evaluate((node: HTMLImageElement) => node.naturalWidth))
    .toBe(width);
}

async function styleOfAccount(account: Locator) {
  return account.evaluate((button) => {
    const name = button.querySelector('.sidebar-profile__name');
    const avatar = button.querySelector('.sidebar-profile__avatar');
    if (!name || !avatar) throw new Error('Expected expanded account');
    const control = getComputedStyle(button);
    const text = getComputedStyle(name);
    const image = getComputedStyle(avatar);
    return {
      height: control.height,
      padding: control.padding,
      direction: control.direction,
      gap: control.gap,
      fontSize: text.fontSize,
      fontWeight: text.fontWeight,
      avatarSize: image.inlineSize,
      avatarRadius: image.borderRadius,
    };
  });
}

for (const language of ['en', 'fa'] as const) {
  test(`mocked workspace and Sprint Board share the ${language} sidebar account and photo`, async ({
    page,
    isMobile,
  }) => {
    const fa = language === 'fa';
    const name = fa ? 'آوا نادری فراهانی' : 'Ava Naderi Farahani';
    const role = fa ? 'توسعه‌دهندهٔ فول‌استک' : 'Full-stack developer';
    const session = await installCatalogMocks(page);
    const media = await mockProfile(page, session, firstPhoto, name, role);
    const menuName = fa ? 'منوی پروفایل' : 'Profile menu';
    const viewProfile = fa ? 'مشاهدهٔ پروفایل' : 'View profile';
    const logout = fa ? 'خروج' : 'Log out';
    await loginToCatalog(page, '/workspaces/10');
    await expect(headerAccount(page)).toBeVisible();
    if (fa) {
      await selectHeaderSetting(page, 'theme');
      await selectHeaderSetting(page, 'language');
    }
    await expect(page.locator('.catalog-shell')).toHaveAttribute('dir', fa ? 'rtl' : 'ltr');
    await expectPhoto(headerAccount(page), 1);
    await headerAccount(page).click();
    await expect(page.getByRole('menuitem', { name: viewProfile })).toBeVisible();
    await page.keyboard.press('Escape');

    async function checkAccount(layout: 'catalog' | 'sprint') {
      const account = await sidebarAccount(page, layout, isMobile);
      await expect(account).toHaveAccessibleName(menuName);
      const nameLabel = account.locator('.sidebar-profile__name');
      await expect(nameLabel).toHaveText(name);
      await expect(account.locator('.sidebar-profile__description')).toHaveText(role);
      expect(await nameLabel.evaluate((node) => node.scrollHeight <= node.clientHeight + 1)).toBe(
        true,
      );
      await expectPhoto(account, 1);
      await account.press('ArrowDown');
      const menu = page.getByRole('menu', { name: menuName });
      // Menu icons are ligature glyphs, so match the label inside the row text.
      await expect(menu.getByRole('menuitem')).toHaveText([
        new RegExp(viewProfile),
        new RegExp(logout),
      ]);
      await expect(menu.getByRole('menuitem', { name: viewProfile })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(account).toBeFocused();
      const style = await styleOfAccount(account);
      await account.click();
      await menu.getByRole('menuitem', { name: viewProfile }).click();
      if (layout === 'catalog') {
        await expect(page).toHaveURL('/profile');
        await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
        await page.goBack();
        await expect(page).toHaveURL('/workspaces/10');
      } else {
        const dialog = page.getByRole('dialog', { name: fa ? 'پروفایل شما' : 'Your profile' });
        await expect(dialog).toContainText(name);
        await expectPhoto(dialog, 1);
        await expect(page.getByRole('dialog')).toHaveCount(1);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        if (!isMobile) await expect(account).toBeFocused();
      }
      return style;
    }

    const catalogStyle = await checkAccount('catalog');
    await page.getByRole('link', { name: /Software Engineering.*Build a better/ }).click();
    await expect(page.locator('.sprint-board')).toHaveAttribute('dir', fa ? 'rtl' : 'ltr');
    await expectPhoto(headerAccount(page), 1);
    expect(await checkAccount('sprint')).toEqual(catalogStyle);
    expect(media.reads).toBe(1);

    if (!isMobile) {
      await page.locator('.sprint-navigation-close').click();
      await expect(page.locator('.sprint-sidebar')).toHaveAttribute('data-collapsed', 'true');
      const collapsed = await sidebarAccount(page, 'sprint', false);
      await expect(collapsed.locator('.sidebar-profile__name')).toHaveCount(0);
      await expectPhoto(collapsed, 1);
      await collapsed.press('ArrowDown');
      await expect(page.getByRole('menu', { name: menuName }).getByRole('menuitem')).toHaveText([
        new RegExp(viewProfile),
        new RegExp(logout),
      ]);
      await page.keyboard.press('Escape');
      await expect(collapsed).toBeFocused();
    }
  });
}

test('mocked profile upload, replacement at the same URL and deletion update account controls', async ({
  page,
  isMobile,
}) => {
  const session = await installCatalogMocks(page);
  const media = await mockProfile(page, session, null);
  await loginToCatalog(page);
  const header = headerAccount(page);
  const initials = (account: Locator) =>
    account.locator('span[aria-hidden="true"]:not(.material-symbol)').first();
  await expect(initials(header)).toHaveText('TM');
  await header.click();
  await page.getByRole('menuitem', { name: 'View profile' }).click();
  await expect(page).toHaveURL('/profile');

  async function editPhoto(photo: Buffer | null) {
    await page.getByRole('button', { name: 'Edit Profile' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit Profile' });
    if (photo) {
      await dialog.getByLabel('Choose profile photo').setInputFiles({
        name: 'photo.png',
        mimeType: 'image/png',
        buffer: photo,
      });
    } else {
      await dialog.getByRole('button', { name: 'Remove Photo' }).click();
    }
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog).toBeHidden();
  }

  const catalogSidebar = () => sidebarAccount(page, 'catalog', isMobile);
  const closeDrawer = async () => {
    if (isMobile) await page.keyboard.press('Escape');
  };
  for (const [width, photo] of [
    [1, firstPhoto],
    [2, secondPhoto],
  ] as const) {
    await editPhoto(photo);
    await expectPhoto(header, width);
    await expectPhoto(await catalogSidebar(), width);
    await closeDrawer();
    await page.goBack();
    await page.getByRole('button', { name: 'Software Engineering', exact: true }).click();
    await expectPhoto(header, width);
    await expectPhoto(await sidebarAccount(page, 'sprint', isMobile), width);
    await closeDrawer();
    await page
      .locator(isMobile ? '.sprint-mobile-brand' : '.sprint-sidebar .sidebar-brand')
      .click();
    await header.click();
    await page.getByRole('menuitem', { name: 'View profile' }).click();
  }
  await editPhoto(null);
  await expect(initials(header)).toHaveText('TM');
  await expect(initials(await catalogSidebar())).toHaveText('TM');
  await closeDrawer();

  await page.goBack();
  await page.getByRole('button', { name: 'Software Engineering', exact: true }).click();
  await expect(initials(header)).toHaveText('TM');
  await expect(initials(await sidebarAccount(page, 'sprint', isMobile))).toHaveText('TM');
  expect(media.writes).toEqual(['PUT', 'PUT', 'DELETE']);
  expect(media.reads).toBe(2);
});

test('mocked reports reuse the current photo and a second account falls back after an image decode failure', async ({
  page,
  isMobile,
}) => {
  const session = await installCatalogMocks(page);
  const previous = await mockProfile(page, session, firstPhoto);
  await installRetroMocks(page, session, []);
  await installBurndownMocks(page, session);
  await loginToCatalog(page, '/boards/21');
  const header = headerAccount(page);
  await expectPhoto(header, 1);
  const original = await header.locator('img').getAttribute('src');

  for (const label of ['Retrospective', 'Burndown Chart', 'Activity Logs']) {
    await sidebarAccount(page, 'sprint', isMobile);
    await page.locator('.sprint-sidebar').getByRole('link', { name: label, exact: true }).click();
    await expectPhoto(header, 1);
    await expectPhoto(await sidebarAccount(page, 'sprint', isMobile), 1);
  }
  expect(previous.reads).toBe(1);
  await (await sidebarAccount(page, 'sprint', isMobile)).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await expect(header).toHaveCount(0);
  await expect.poll(() => session.requests.includes('/api/accounts/logout/')).toBe(true);
  expect(
    await page.evaluate(
      async (src) =>
        fetch(src ?? '').then(
          () => true,
          () => false,
        ),
      original,
    ),
  ).toBe(false);

  const nextSession = await installCatalogMocks(page, 700);
  const next = await mockProfile(page, nextSession, Buffer.from('invalid image'), 'Next User');
  await loginToCatalog(page, '/boards/21', '09120000001');
  const account = await sidebarAccount(page, 'sprint', isMobile);
  await expect.poll(() => next.reads).toBe(1);
  await expect(account.locator('.sidebar-profile__name')).toHaveText('Next User');
  await expect(
    account.locator('span[aria-hidden="true"]:not(.material-symbol)').first(),
  ).toHaveText('NU');
  await expect(account.locator('img')).toHaveCount(0);
  if (isMobile) await page.keyboard.press('Escape');
  await expect(header.locator('span[aria-hidden="true"]:not(.material-symbol)').first()).toHaveText(
    'NU',
  );
  await expect(header.locator('img')).toHaveCount(0);
});
