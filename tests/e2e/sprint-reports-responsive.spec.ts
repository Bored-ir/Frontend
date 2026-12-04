import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { burndownReport, installBurndownMocks } from './burndown-mocks';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { entryFixture, installRetroMocks, retroFixture } from './retrospective-mocks';

async function expectNoPageOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const shell = document.querySelector('#sprint-workspace');
        return (
          document.documentElement.scrollWidth <= document.documentElement.clientWidth &&
          (shell ? shell.scrollWidth <= shell.clientWidth : false)
        );
      }),
    )
    .toBe(true);
}

test('report pages fit narrow, tablet and desktop viewports with localized portals and keyboard controls', async ({
  page,
  isMobile,
}, testInfo) => {
  test.setTimeout(90_000);
  const catalog = await installCatalogMocks(page);
  const retro = retroFixture(3);
  retro.title = 'بازنگری · Sprint summary';
  retro.summary = 'متن آزمایشی فارسی mixed-content ' + 'Review'.repeat(30);
  const first = retro.lists[0];
  if (!first) throw new Error('Expected list fixture');
  for (const [index, name] of [
    'What went wrong',
    'How to improve',
    'بازنگری و گفت‌وگو ' + 'Long'.repeat(18),
  ].entries()) {
    const id = first.id + index + 1;
    retro.lists.push({
      ...first,
      id,
      name,
      position: index + 1,
      entries: [
        entryFixture(5000 + id, id, 'Review the handoff with the team before the next sprint.', {
          votes: { 700: 'like', 702: 'dislike' },
        }),
      ],
    });
  }
  await installRetroMocks(page, catalog, [retro]);
  const burndown = await installBurndownMocks(page, catalog);
  burndown.entries.set(3, [
    burndownReport(2, { report_date: '2026-11-21', estimated: 6, done: 3 }),
    burndownReport(3, { report_date: '2026-11-22', estimated: 4, done: 4 }),
    burndownReport(4, { report_date: '2026-11-23', estimated: 5, done: 4 }),
    burndownReport(5, { report_date: '2026-11-26', estimated: 4, done: 0 }),
    burndownReport(1, {
      estimated: 0,
      done: null,
      description: 'گزارش work-item-23 ' + 'Long'.repeat(75),
    }),
  ]);
  const folder = `.local/evidence/${testInfo.project.name}`;
  await mkdir(folder, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const pixel = page.viewportSize();
  const widths = isMobile ? [320, pixel?.width ?? 393] : [640, 650, 651, 767, 768, 1440, 1920];
  const evidenceWidths = isMobile ? widths : [768, 1440, 1920];

  for (const { lang, theme } of [
    { lang: 'en', theme: 'light' },
    { lang: 'en', theme: 'dark' },
    { lang: 'fa', theme: 'light' },
    { lang: 'fa', theme: 'dark' },
  ]) {
    const fa = lang === 'fa';
    for (const feature of ['retrospective', 'burndown']) {
      const route = `/boards/21/${feature}?sprint=3&lang=${lang}&theme=${theme}`;
      if (lang === 'en' && theme === 'light' && feature === 'retrospective')
        await loginToCatalog(page, route);
      else await page.goto(route);
      const body = page.locator('.sprint-board');
      await expect(body).toHaveAttribute('data-theme', theme);
      await expect(page.locator('#sprint-workspace')).toHaveAttribute('dir', fa ? 'rtl' : 'ltr');
      const control =
        feature === 'retrospective'
          ? page.getByRole('button', { name: fa ? 'تنظیمات بازنگری' : 'Retrospective settings' })
          : page
              .locator('.burndown-daily-effort')
              .getByRole('button', { name: fa ? /^تاریخ ·/ : /^Date ·/ });
      await expect(control).toBeVisible();
      for (const width of widths) {
        await page.setViewportSize({
          width,
          height: width === 1920 ? 952 : (pixel?.height ?? 840),
        });
        await expectNoPageOverflow(page);
        if (feature === 'retrospective' && width === 1440) {
          for (const name of ['What went well', 'What went wrong', 'How to improve']) {
            const title = page.getByRole('heading', { name, exact: true });
            await expect(title).toBeVisible();
            expect(
              await title.evaluate(
                (element) =>
                  element.getBoundingClientRect().height <=
                  parseFloat(getComputedStyle(element).lineHeight) + 1,
              ),
            ).toBe(true);
          }
        }
        if (evidenceWidths.includes(width)) {
          await page.screenshot({
            path: `${folder}/${feature}-${width}-${lang}-${theme}.png`,
            scale: 'css',
          });
          if (feature === 'burndown' && width === 1920 && lang === 'en' && theme === 'light') {
            await page.locator('.burndown-contribution-log').scrollIntoViewIfNeeded();
            await page.screenshot({
              path: `${folder}/${feature}-${width}-${lang}-${theme}-contribution-log.png`,
              scale: 'css',
            });
          }
        }
      }

      await control.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog').last();
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate((el) => getComputedStyle(el).direction)).toBe(
        fa ? 'rtl' : 'ltr',
      );
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(control).toBeFocused();

      if (feature === 'burndown' && fa && theme === 'dark') {
        const dateFilter = page.getByRole('button', { name: 'همه تاریخ‌ها' });
        await dateFilter.focus();
        await page.keyboard.press('Enter');
        const filter = page.getByRole('dialog', { name: 'فیلتر تاریخ‌ها' });
        await expect(filter).toBeVisible();
        await filter.getByRole('button', { name: /^از تاریخ ·/ }).click();
        const calendar = filter.getByRole('dialog', { name: 'از تاریخ', exact: true });
        await expect(calendar).toHaveCSS('direction', 'rtl');
        await page.keyboard.press('Escape');
        await expect(calendar).toBeHidden();
        await expect(filter).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(filter).toBeHidden();
        await expect(dateFilter).toBeFocused();
      }

      if (isMobile) {
        await page.setViewportSize({ width: 320, height: pixel?.height ?? 780 });
        const end =
          feature === 'retrospective'
            ? page.locator('.retro-column--active-mobile .retro-add-comment')
            : page.locator('.burndown-api > details > summary');
        // This control sits near the end of each phone layout, above the fixed bar.
        await end.evaluate((element) => element.scrollIntoView({ block: 'center' }));
        const bar = page.locator('.sprint-bottom-navigation');
        const controlBounds = await end.boundingBox();
        const barBounds = await bar.boundingBox();
        expect(
          controlBounds && barBounds && controlBounds.y + controlBounds.height < barBounds.y,
        ).toBe(true);
      }

      if (fa && theme === 'dark') {
        await page.setViewportSize({ width: 640, height: 900 });
        await page.locator('#sprint-workspace').evaluate((element) => {
          element.style.zoom = '2';
        });
        await expectNoPageOverflow(page);
        await control.scrollIntoViewIfNeeded();
        await expect(control).toBeInViewport();
        await page.screenshot({
          path: `${folder}/${feature}-fa-dark-css-zoom-200.png`,
          scale: 'css',
        });
        await page.locator('#sprint-workspace').evaluate((element) => {
          element.style.zoom = '';
        });
      }
    }
  }
});
