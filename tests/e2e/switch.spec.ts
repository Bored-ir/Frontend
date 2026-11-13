import { expect, test } from '@playwright/test';

import { expectSwitchGeometry } from './switch-geometry';

for (const path of ['/ui-kit', '/ui-kit-glass']) {
  test(`${path} switch thumbs stay contained across responsive layouts and state changes`, async ({
    page,
  }) => {
    await page.goto(path);
    const ltr = page.getByRole('switch', { name: 'Email notifications', exact: true });
    const rtl = page.getByRole('switch', { name: 'اعلان‌های نمونه فعال هستند', exact: true });

    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') {
        await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
      }
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      // Cross the sm breakpoint in both directions, including the hosted 393 → 768 failure.
      for (const width of [320, 393, 768, 1440, 393]) {
        await page.setViewportSize({ width, height: 900 });
        for (const { toggle, direction } of [
          { toggle: ltr, direction: 'ltr' },
          { toggle: rtl, direction: 'rtl' },
        ] as const) {
          await expectSwitchGeometry(toggle, { checked: true, direction });
          await toggle.focus();
          await page.keyboard.press('Space');
          await expectSwitchGeometry(toggle, { checked: false, direction });
          await expect(toggle).toBeFocused();
          await page.keyboard.press('Enter');
          await expectSwitchGeometry(toggle, { checked: true, direction });
          await expect(toggle).toBeFocused();
        }
      }
    }
  });
}
