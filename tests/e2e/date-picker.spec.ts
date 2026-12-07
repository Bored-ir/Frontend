import { expect, test, type Locator } from '@playwright/test';
import { uiKitPreviewOrigin } from './ui-kit-preview';

import { textContrast } from './contrast';

test.use({ baseURL: uiKitPreviewOrigin });

const numberedDay = (grid: Locator, number: string) =>
  grid.getByRole('button').filter({ hasText: new RegExp('^' + number + '$') });

for (const path of ['/ui-kit', '/ui-kit-glass']) {
  for (const theme of ['light', 'dark']) {
    test(`${path} ${theme} sprint limits, Solar Hijri navigation and popup focus`, async ({
      page,
    }, testInfo) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript((value) => localStorage.setItem('tak-ray-theme', value), theme);
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const examples = page.getByRole('region', { name: 'Sprint date pickers' });
      const gregorian = examples.getByRole('group', { name: '14-day Gregorian sprint' });
      let grid = gregorian.getByRole('grid');
      await expect(grid).toHaveAccessibleName('November 2026');
      await expect(grid.locator('button:enabled')).toHaveCount(8);
      await expect(numberedDay(grid, '22')).toBeDisabled();
      await expect(gregorian.getByRole('button', { name: 'Previous month' })).toBeDisabled();
      await numberedDay(grid, '23').focus();
      await page.keyboard.press('ArrowLeft');
      await expect(numberedDay(grid, '23')).toBeFocused();
      await page.keyboard.press('PageDown');
      await expect(grid).toHaveAccessibleName('December 2026');
      await expect(numberedDay(grid, '6')).toBeFocused();
      await expect(grid.locator('button:enabled')).toHaveCount(6);
      await expect(numberedDay(grid, '7')).toBeDisabled();
      await expect(gregorian.getByRole('button', { name: 'Next month' })).toBeDisabled();
      await page.keyboard.press('Enter');
      await gregorian.getByRole('button', { name: 'Apply', exact: true }).click();
      await expect(gregorian.getByRole('status')).toContainText('Dec 6, 2026');
      const trigger = gregorian.getByRole('button', { name: 'Open 14-day picker' });
      await trigger.click();
      let popup = page.getByRole('dialog', { name: '14-day sprint date' });
      await expect(popup.locator('button[tabindex="0"]')).toBeFocused();
      await expect(numberedDay(popup.getByRole('grid'), '7')).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();

      const persian = examples.getByRole('group', { name: 'Persian sprint', exact: true });
      grid = persian.getByRole('grid');
      await expect(grid).toHaveAccessibleName(/اسفند/);
      await expect(grid.locator('button:enabled')).toHaveCount(3);
      await expect(grid.getByRole('columnheader').first()).toHaveAccessibleName('شنبه');
      await expect(numberedDay(grid, '۲۶')).toBeDisabled();
      await numberedDay(grid, '۲۹').focus();
      await page.keyboard.press('ArrowLeft');
      await expect(grid).toHaveAccessibleName(/فروردین/);
      await expect(numberedDay(grid, '۱')).toBeFocused();
      await expect(numberedDay(grid, '۱')).toHaveAttribute('aria-label', /۱۴۰۵/);
      await expect(grid.locator('button:enabled')).toHaveCount(14);
      await expect(numberedDay(grid, '۱۵')).toBeDisabled();
      await page.keyboard.press('ArrowRight');
      await expect(grid).toHaveAccessibleName(/اسفند/);
      await expect(numberedDay(grid, '۲۹')).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
      await persian.getByRole('button', { name: 'انتخاب', exact: true }).click();
      await expect(persian.getByRole('status')).toContainText('فروردین');
      const persianTrigger = persian.getByRole('button', { name: 'انتخاب تاریخ اسپرینت' });
      await persianTrigger.click();
      popup = page.getByRole('dialog', { name: 'تاریخ اسپرینت شمسی' });
      await expect(popup).toHaveCSS('direction', 'rtl');
      await expect(popup).toHaveAttribute('lang', 'fa-IR');
      await expect(numberedDay(popup.getByRole('grid'), '۱')).toBeFocused();
      const panel = popup.getByRole('grid').locator('..');
      expect(
        await textContrast(popup.getByRole('button', { name: 'انتخاب', exact: true })),
      ).toBeGreaterThanOrEqual(4.5);
      expect(await textContrast(numberedDay(popup.getByRole('grid'), '۱'))).toBeGreaterThanOrEqual(
        4.5,
      );
      if (path.endsWith('glass')) {
        await expect(panel).toHaveCSS('backdrop-filter', 'blur(24px) saturate(1.5)');
        const style = await panel.evaluate((element) => {
          const css = getComputedStyle(element);
          return {
            background: css.backgroundColor,
            sheen: css.backgroundImage,
            shadow: css.boxShadow,
          };
        });
        expect(style.background).toContain(theme === 'light' ? '0.76' : '0.8');
        expect(style.sheen).not.toBe('none');
        expect(style.shadow).not.toBe('none');
      }
      const bounds = await popup.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds?.x).toBeGreaterThanOrEqual(7);
      expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(
        (page.viewportSize()?.width ?? 0) - 7,
      );
      await popup.screenshot({ path: testInfo.outputPath('persian-sprint-' + theme + '.png') });
      await popup.getByRole('button', { name: 'پاک کردن' }).click();
      await expect(popup).toBeHidden();
      await expect(persianTrigger).toBeFocused();
      await expect(persian.getByRole('status')).toHaveText('تاریخی انتخاب نشده است');

      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        if (width === 320) {
          await persianTrigger.click();
          const compactPopup = page.getByRole('dialog', { name: 'تاریخ اسپرینت شمسی' });
          await expect(compactPopup.locator('button[tabindex="0"]')).toBeFocused();
          const compactBounds = await compactPopup.boundingBox();
          expect(compactBounds?.x).toBeGreaterThanOrEqual(7);
          expect((compactBounds?.x ?? 0) + (compactBounds?.width ?? 0)).toBeLessThanOrEqual(313);
          await compactPopup.screenshot({
            path: testInfo.outputPath('persian-sprint-320-' + theme + '.png'),
          });
          await page.keyboard.press('Escape');
          await expect(persianTrigger).toBeFocused();
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
      }
      await examples.screenshot({ path: testInfo.outputPath('date-pickers-' + theme + '.png') });
      expect(errors).toEqual([]);
    });
  }
}
