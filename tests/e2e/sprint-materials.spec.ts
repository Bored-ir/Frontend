import { expect, test, type Locator } from '@playwright/test';

async function expectFullStatusLabel(status: Locator) {
  const geometry = await status.evaluate((button) => {
    const label = button.querySelector('span');
    const icon = button.querySelector('svg');
    if (!label || !icon) throw new Error('Status must retain its label and dropdown icon');
    const text = document.createRange();
    text.selectNodeContents(label);
    const bounds = text.getBoundingClientRect();
    const control = button.getBoundingClientRect();
    const arrow = icon.getBoundingClientRect();
    return {
      fits: label.scrollWidth <= label.clientWidth + 1,
      contained: bounds.left >= control.left && bounds.right <= control.right,
      clearOfArrow:
        getComputedStyle(button).direction === 'rtl'
          ? bounds.left >= arrow.right
          : bounds.right <= arrow.left,
    };
  });
  expect(geometry).toEqual({ fits: true, contained: true, clearOfArrow: true });
}

for (const theme of ['light', 'dark']) {
  test(`card modal and lists follow the theme and status labels stay readable (${theme})`, async ({
    page,
  }) => {
    const glass = theme === 'light' ? 'rgba(255, 255, 255, 0.42)' : 'rgba(30, 34, 48, 0.48)';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const locale of ['en', 'fa']) {
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(`/sprint-board?mode=demo&theme=${theme}&lang=${locale}&task=101`);
        const panel = page.getByRole('dialog', {
          name: locale === 'fa' ? 'جزئیات کارت' : 'Card details',
        });
        await expect(panel).toBeVisible();
        const status = panel.getByRole('button', {
          name: locale === 'fa' ? 'وضعیت' : 'Status',
          exact: true,
        });
        await expect(status).toHaveText(locale === 'fa' ? 'در دست انجام' : 'In Progress');
        await expectFullStatusLabel(status);
        const initials = await panel
          .locator('.card-members-row [title="Aria Chen"]')
          .evaluate((avatar) => {
            const text = avatar.querySelector('[aria-hidden]');
            if (!text) throw new Error('The sample assignee must have visible initials');
            const range = document.createRange();
            range.selectNodeContents(text);
            return { text: text.textContent, lines: range.getClientRects().length };
          });
        expect(initials).toEqual({ text: 'AC', lines: 1 });
        const material = await panel.locator('.card-details-panel').evaluate(() => {
          const column = document.querySelector('.sprint-column');
          if (!column) throw new Error('Board must retain its lists');
          const listStyle = getComputedStyle(column);
          return {
            listFill: listStyle.backgroundColor,
            listBlur: listStyle.backdropFilter,
          };
        });
        await expect(panel.locator('.card-details-panel')).toHaveCSS(
          'background-color',
          theme === 'dark' ? 'rgb(30, 34, 48)' : 'rgb(255, 255, 255)',
        );
        expect(material.listFill).toBe(glass);
        expect(material.listBlur).toContain('blur(24px)');
        await status.click();
        const menu = panel.getByRole('listbox');
        await expect(menu).toBeInViewport({ ratio: 1 });
        await expect(menu.getByRole('option', { selected: true })).toHaveText(
          locale === 'fa' ? 'در دست انجام' : 'In Progress',
        );
        await page.keyboard.press('Escape');
        await expect(status).toBeFocused();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
      }
    }
  });
}

test('long custom status names wrap inside the details selector and still allow moving a task', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/sprint-board?mode=demo&theme=dark');
  await page.getByRole('button', { name: 'In Progress actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Rename list', exact: true }).click();
  const rename = page.getByRole('dialog', { name: 'Rename list', exact: true });
  const name = 'In Progress — preparing the release and checking integration';
  await rename.getByLabel('List name').fill(name);
  await rename.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Implement real-time updates', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Card details' });
  const status = panel.getByRole('button', { name: 'Status', exact: true });
  await expect(status).toHaveText(name);
  await expectFullStatusLabel(status);
  await status.click();
  await panel.getByRole('option', { name: 'Review', exact: true }).click();
  await expect(status).toHaveText('Review');
  await panel.getByRole('button', { name: 'Close card details' }).click();
  await expect(page.locator('[data-column-id="3"] [data-task-id="101"]')).toBeVisible();
});
