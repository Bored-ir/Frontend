import { expect, test } from '@playwright/test';
import { uiKitPreviewOrigin } from './ui-kit-preview';
import { textContrast } from './contrast';

for (const path of ['/ui-kit', '/ui-kit-glass']) {
  test(path + ' nested overlays, keyboard entry and viewport collisions', async ({ page }) => {
    await page.goto(new URL(path, uiKitPreviewOrigin).href);
    const settingsTrigger = page.getByRole('button', { name: 'Large settings', exact: true });
    await settingsTrigger.click();
    const dialog = page.getByRole('dialog', { name: 'Board settings', exact: true });
    await expect(dialog).toBeVisible();
    const visibility = dialog.getByRole('button', { name: 'Visibility' });
    await dialog.getByRole('button', { name: 'Close dialog', exact: true }).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: 'Save changes', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Close dialog', exact: true })).toBeFocused();
    await visibility.focus();
    await page.keyboard.press('ArrowDown');
    const listbox = dialog.getByRole('listbox');
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole('option', { name: 'Team', exact: true })).toBeFocused();
    const option = listbox.getByRole('option').last();
    await option.click();
    await expect(visibility).toBeFocused();
    await visibility.click();
    await page.keyboard.press('Escape');
    await expect(listbox).toBeHidden();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(settingsTrigger).toBeFocused();

    const date = page.getByRole('button', { name: 'Date picker', exact: true });
    await date.scrollIntoViewIfNeeded();
    await date.evaluate((element) =>
      window.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight + 12),
    );
    await date.click({ force: true });
    const calendar = page.getByRole('dialog', { name: 'Pick a date', exact: true });
    await expect(calendar).toBeVisible();
    const bounds = await calendar.boundingBox();
    const viewport = page.viewportSize();
    expect(bounds).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(bounds?.x).toBeGreaterThanOrEqual(7);
    expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual((viewport?.width ?? 0) - 7);
    expect(bounds?.y).toBeGreaterThanOrEqual(7);
    expect((bounds?.y ?? 0) + (bounds?.height ?? 0)).toBeLessThanOrEqual(
      (viewport?.height ?? 0) - 7,
    );
    await page.keyboard.press('Escape');
    await expect(date).toBeFocused();
  });

  test(path + ' chart, voting, checklist, creation and detail interactions', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(new URL(path, uiKitPreviewOrigin).href);
    const advanced = page.locator('[data-advanced-kit]');
    const chart = page.getByRole('figure', { name: 'Sprint burndown' });
    await expect(chart.locator('span').filter({ hasText: /^Estimated$/ })).toBeVisible();
    await chart.getByRole('button', { name: 'Day 1', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(chart.getByRole('button', { name: 'Day 2', exact: true })).toBeFocused();
    await chart.getByRole('button', { name: 'Day 4', exact: true }).click();
    await expect(chart.getByRole('status')).toContainText('Actual Not observed');
    await expect(chart.getByRole('status')).toContainText('Estimated 23');
    await chart.getByText('View source data', { exact: true }).click();
    await expect(chart.getByRole('columnheader', { name: 'Estimated', exact: true })).toBeVisible();
    await expect(chart.getByRole('row', { name: 'Day 4 20 Not observed 23' })).toBeVisible();
    const states = advanced.getByRole('group', { name: 'Chart data state' });
    await states.getByRole('button', { name: 'Error', exact: true }).click();
    await expect(chart.getByText('Example observations could not be loaded.')).toBeVisible();
    await chart.getByRole('button', { name: 'Retry' }).click();
    await expect(chart.getByRole('img')).toBeVisible();
    await states.getByRole('button', { name: 'Empty', exact: true }).click();
    await expect(chart.getByText('This example has no observations yet.')).toBeVisible();
    await states.getByRole('button', { name: 'Loading', exact: true }).click();
    await expect(chart.getByRole('status')).toContainText('Loading');
    await states.getByRole('button', { name: 'Ready', exact: true }).click();

    const vote = advanced.getByRole('button', { name: 'Vote for clearer review feedback' });
    await vote.click();
    await expect(vote).toHaveAttribute('aria-pressed', 'true');
    await expect(vote).toContainText('5');
    await vote.click();
    await expect(vote).toContainText('4');
    await advanced
      .getByRole('checkbox', { name: 'Check keyboard entry and focus return', exact: true })
      .check();
    const checklist = advanced.getByRole('region', { name: 'Review checklist' });
    await expect(checklist.getByRole('status')).toHaveText('2/3 completed');
    await checklist.getByLabel('New checklist item').fill('Test custom example');
    await checklist.getByRole('button', { name: 'Add item' }).click();
    await expect(checklist.getByRole('checkbox', { name: 'Test custom example' })).toBeVisible();

    await advanced.getByRole('button', { name: 'Create example task', exact: true }).click();
    const create = page.getByRole('dialog', { name: 'Create example task', exact: true });
    await create.getByRole('button', { name: 'Add example', exact: true }).click();
    await expect(create.getByRole('alert')).toContainText('Enter an example task title.');
    await create.getByLabel('Example task title').fill('Keyboard review example');
    await create.getByRole('button', { name: 'Example task status' }).click();
    await create.getByRole('option', { name: 'In Progress' }).click();
    await create.getByRole('button', { name: 'Add example', exact: true }).click();
    await expect(create).toBeHidden();
    await expect(
      advanced.getByRole('heading', { name: 'Keyboard review example', exact: true }),
    ).toBeVisible();
    const inspect = advanced.getByRole('button', { name: 'Inspect example' }).first();
    await inspect.click();
    const detail = page.getByRole('dialog', { name: 'Task detail example' });
    await detail.getByRole('button', { name: 'Detail status' }).click();
    await detail.getByRole('option', { name: 'In Review' }).click();
    await expect(detail).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(detail).toBeHidden();
    await expect(inspect).toBeFocused();
    expect(errors).toEqual([]);
  });

  for (const theme of ['light', 'dark']) {
    test(`${path} three chart series support responsive themes and RTL inspection (${theme})`, async ({
      page,
    }, testInfo) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(new URL(path, uiKitPreviewOrigin).href);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const chart = page.getByRole('figure', { name: 'Sprint burndown' });
      const legend = chart.locator('span').filter({ hasText: /^Estimated$/ });
      const ideal = chart.locator('[data-series="ideal"] polyline').first();
      const actual = chart.locator('[data-series="actual"] polyline').first();
      const estimated = chart.locator('[data-series="estimated"] polyline').first();
      await expect(ideal).toHaveAttribute('stroke-dasharray', '6 5');
      await expect(actual).not.toHaveAttribute('stroke-dasharray');
      await expect(estimated).toHaveAttribute('stroke-dasharray', '2 5');
      if (theme === 'dark')
        await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
      expect(await textContrast(legend), theme + ' estimated legend').toBeGreaterThanOrEqual(4.5);
      const colors = await Promise.all(
        [ideal, actual, estimated].map((line) =>
          line.evaluate((element) => getComputedStyle(element).stroke),
        ),
      );
      expect(new Set(colors).size).toBe(3);
      expect(colors).not.toContain('none');
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const rtl = width !== 768;
        // Exercise the reusable chart under a caller-supplied direction.
        await chart.evaluate(
          (element, direction) => element.setAttribute('dir', direction),
          rtl ? 'rtl' : 'ltr',
        );
        await chart.getByRole('button', { name: 'Day 1', exact: true }).focus();
        await page.keyboard.press(rtl ? 'ArrowLeft' : 'ArrowRight');
        await expect(chart.getByRole('button', { name: 'Day 2', exact: true })).toBeFocused();
        await chart.getByRole('button', { name: 'Day 4', exact: true }).click();
        await expect(chart.getByRole('status')).toContainText('Actual Not observed · Estimated 23');
        await expect(chart.getByRole('img')).toHaveCSS('direction', 'ltr');
        const marker = chart.locator('[data-series="estimated"] > line').nth(7);
        await chart.getByRole('img').scrollIntoViewIfNeeded();
        // SVG point markers have zero-area bounds; move onto the visible round stroke.
        const bounds = await marker.boundingBox();
        if (!bounds) throw new Error('Expected an estimated marker in the rendered chart');
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await expect(chart.getByRole('status')).toContainText(
          'Day 8: Ideal 4 · Actual Not observed · Estimated 8',
        );
        const source = chart.getByText('View source data', { exact: true });
        await source.click();
        await expect(chart.getByRole('row', { name: 'Day 4 20 Not observed 23' })).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `${theme} at ${width}px`,
        ).toBe(true);
        if (width !== 768)
          await chart.screenshot({
            path: testInfo.outputPath(theme + '-' + width + '-chart.png'),
            scale: 'css',
            style: 'header.sticky { visibility: hidden; }',
          });
        await source.click();
      }
      expect(errors).toEqual([]);
    });
  }

  test(path + ' theme, RTL, glass and responsive visual evidence', async ({ page }) => {
    await page.goto(new URL(path, uiKitPreviewOrigin).href);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark')
        await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
      const variants = page.locator('main > section').nth(1);
      for (const label of ['Primary', 'Success', 'Danger', 'Secondary']) {
        const button = variants.getByRole('button', { name: label, exact: true });
        await button.scrollIntoViewIfNeeded();
        expect(await textContrast(button), theme + ' ' + label).toBeGreaterThanOrEqual(4.5);
        await button.hover();
        expect(await textContrast(button), theme + ' ' + label + ' hover').toBeGreaterThanOrEqual(
          4.5,
        );
        await page.mouse.down();
        expect(await textContrast(button), theme + ' ' + label + ' active').toBeGreaterThanOrEqual(
          4.5,
        );
        await page.mouse.up();
        await button.focus();
        expect(await textContrast(button), theme + ' ' + label + ' focus').toBeGreaterThanOrEqual(
          4.5,
        );
      }
      const badges = page.locator('main > section').nth(5);
      for (const label of ['In Progress', 'In Review', 'Completed', 'Blocked']) {
        expect(
          await textContrast(
            badges
              .locator('span')
              .filter({ hasText: new RegExp('^' + label + '$') })
              .first(),
          ),
          theme + ' ' + label,
        ).toBeGreaterThanOrEqual(4.5);
      }
      // Match the original dark-theme desktop-width contrast check, with state isolated
      // from the separate RTL widgets and screenshot scenario.
      if (theme === 'light') await page.setViewportSize({ width: 1440, height: 900 });
    }
  });

  test(path + ' RTL, glass and responsive visual evidence', async ({ page }, testInfo) => {
    await page.goto(new URL(path, uiKitPreviewOrigin).href);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark')
        await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
      for (const width of [320, 393, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const rtl = page.locator('[data-advanced-kit] [dir="rtl"]');
        const thumb = rtl.getByRole('switch').locator('span');
        await expect(thumb).toBeVisible();
        // Read both rectangles together so viewport changes cannot shift one measurement.
        const { leftInset, rightInset } = await thumb.evaluate((element) => {
          const track = element.parentElement;
          if (!track) throw new Error('Switch thumb has no track');
          const thumbBounds = element.getBoundingClientRect();
          const trackBounds = track.getBoundingClientRect();
          return {
            leftInset: thumbBounds.left - trackBounds.left,
            rightInset: trackBounds.right - thumbBounds.right,
          };
        });
        expect(
          leftInset,
          `Left switch inset at ${width}px in ${theme} mode`,
        ).toBeGreaterThanOrEqual(0);
        expect(
          rightInset,
          `Right switch inset at ${width}px in ${theme} mode`,
        ).toBeGreaterThanOrEqual(0);
        await rtl.getByRole('tab', { name: 'نمای کلی' }).focus();
        await page.keyboard.press('ArrowLeft');
        await expect(rtl.getByRole('tab', { name: 'جزئیات' })).toBeFocused();
        await rtl.getByRole('tab', { name: 'نمای کلی' }).click();
        if (width === 320) {
          await rtl.getByRole('button', { name: 'تاریخ میلادی' }).click();
          const calendar = page.getByRole('dialog', { name: 'تاریخ میلادی' });
          await expect(calendar).toHaveCSS('direction', 'rtl');
          await expect(calendar).toHaveAttribute('lang', 'fa-IR');
          await expect(calendar.locator('[role="grid"] button[tabindex="0"]')).toBeFocused();
          const bounds = await calendar.boundingBox();
          expect(bounds?.x).toBeGreaterThanOrEqual(7);
          expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(313);
          await page.keyboard.press('Escape');
        }
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
        expect(fits).toBe(true);
        if (width === 393 || width === 1440) {
          await page.locator('[data-advanced-kit]').screenshot({
            path: testInfo.outputPath(theme + '-' + width + '-advanced.png'),
            scale: 'css',
            style: 'header.sticky { visibility: hidden; }',
          });
        }
      }
      if (path.endsWith('glass')) {
        const panel = page.locator('main > section').first();
        const computed = await panel.evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            background: style.backgroundColor,
            blur: style.backdropFilter,
            radius: style.borderRadius,
            shadow: style.boxShadow,
          };
        });
        expect(computed.background).not.toBe('rgba(0, 0, 0, 0)');
        expect(computed.blur).not.toBe('none');
        expect(computed.radius).not.toBe('0px');
        expect(computed.shadow).not.toBe('none');
      }
    }
    await page.goto('/karboard');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });
}
