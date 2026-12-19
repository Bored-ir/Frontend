import { expect, test } from '@playwright/test';

test('completion keeps a white tick, green fill and keyboard focus over custom backgrounds', async ({
  page,
  isMobile,
}) => {
  await page.setViewportSize({ width: isMobile ? 375 : 1024, height: 812 });
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 1;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Missing canvas');
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = 'white';
    context.fillRect(1, 0, 1, 1);
    localStorage.setItem(
      'tak-ray-board-theme:1',
      JSON.stringify({ preset: 'default', customImage: canvas.toDataURL() }),
    );
  });
  for (const theme of ['dark', 'light']) {
    for (const lang of ['en', 'fa']) {
      await page.goto(`/sprint-board?mode=demo&theme=${theme}&lang=${lang}`);
      await expect(page.locator('.sprint-board-content')).toHaveCSS(
        'background-image',
        /data:image/,
      );
      const card = page.locator('[data-task-key="KB-101"]');
      const control = card.getByRole('checkbox');
      const circle = card.locator('input + span');
      await expect(control).not.toBeChecked();
      await control.press('Space');
      await expect(control).toBeChecked();
      await expect(control).toBeFocused();
      await expect(circle).toHaveCSS('outline-width', '2px');
      for (const palette of ['theme_1', 'theme_2', 'theme_3']) {
        await page.evaluate((value) => {
          document.documentElement.dataset.profileTheme = value;
        }, palette);
        await expect(circle).toHaveCSS('background-color', 'rgb(33, 110, 78)');
        await expect(card.locator('input ~ [data-symbol="check"]')).toHaveCSS(
          'color',
          'rgb(255, 255, 255)',
        );
      }
      await control.press('Space');
      await expect(control).not.toBeChecked();
      await expect(circle).not.toHaveCSS('background-color', 'rgb(33, 110, 78)');
    }
  }
});
