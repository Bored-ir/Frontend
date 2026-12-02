import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { burndownReport, installBurndownMocks } from './burndown-mocks';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { installRetroMocks, retroFixture } from './retrospective-mocks';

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
  const catalog = await installCatalogMocks(page);
  const retro = retroFixture(3);
  retro.title = 'بازنگری · Sprint summary';
  retro.summary = 'متن آزمایشی فارسی mixed-content ' + 'Review'.repeat(30);
  const long = retro.lists[0];
  if (!long) throw new Error('Expected list fixture');
  long.name = 'بازنگری و گفت‌وگو ' + 'Long'.repeat(18);
  await installRetroMocks(page, catalog, [retro]);
  const burndown = await installBurndownMocks(page, catalog);
  burndown.entries.set(3, [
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
  const widths = isMobile ? [320, pixel?.width ?? 393] : [640, 650, 651, 767, 768, 1440];
  const evidenceWidths = isMobile ? widths : [768, 1440];

  for (const { lang, theme } of [
    { lang: 'en', theme: 'light' },
    { lang: 'fa', theme: 'dark' },
  ]) {
    const fa = lang === 'fa';
    for (const feature of ['retrospective', 'burndown']) {
      const route = `/boards/21/${feature}?sprint=3&lang=${lang}&theme=${theme}`;
      if (lang === 'en' && feature === 'retrospective') await loginToCatalog(page, route);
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
        await page.setViewportSize({ width, height: pixel?.height ?? 840 });
        await expectNoPageOverflow(page);
        if (evidenceWidths.includes(width)) {
          await page.screenshot({
            path: `${folder}/${feature}-${width}-${lang}-${theme}.png`,
            scale: 'css',
          });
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

      if (fa) {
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
