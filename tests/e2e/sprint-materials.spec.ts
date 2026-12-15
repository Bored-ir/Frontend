import { expect, test, type Locator } from '@playwright/test';
import { cardDetails, closeCardDetails } from './card-details';

async function expectFullStatusLabel(status: Locator) {
  const geometry = await status.evaluate((button) => {
    const label = button.querySelector('span') ?? button;
    const icon = button.querySelector('svg');
    const text = document.createRange();
    text.selectNodeContents(label.childNodes.length ? label : button);
    const bounds = text.getBoundingClientRect();
    const control = button.getBoundingClientRect();
    const arrow = icon?.getBoundingClientRect();
    return {
      fits: label.scrollWidth <= label.clientWidth + 1,
      contained: bounds.left >= control.left - 1 && bounds.right <= control.right + 1,
      clearOfArrow: arrow
        ? getComputedStyle(button).direction === 'rtl'
          ? bounds.left + 1 >= arrow.right
          : bounds.right <= arrow.left + 1
        : true,
    };
  });
  expect(geometry).toEqual({ fits: true, contained: true, clearOfArrow: true });
}

function parseComputedColor(value: string): [number, number, number, number] {
  const rgba = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(value);
  if (rgba)
    return [
      Number(rgba[1]),
      Number(rgba[2]),
      Number(rgba[3]),
      rgba[4] === undefined ? 1 : Number(rgba[4]),
    ];
  const srgb = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(value);
  if (!srgb) throw new Error(`Unsupported computed color: ${value}`);
  return [
    Number(srgb[1]) * 255,
    Number(srgb[2]) * 255,
    Number(srgb[3]) * 255,
    srgb[4] === undefined ? 1 : Number(srgb[4]),
  ];
}

function expectEquivalentColorValue(actual: string, expected: string) {
  const actualChannels = parseComputedColor(actual);
  const expectedChannels = parseComputedColor(expected);
  expect(
    actualChannels.every((channel, index) => {
      const expectedChannel = expectedChannels[index];
      return (
        expectedChannel !== undefined &&
        Math.abs(channel - expectedChannel) <= (index === 3 ? 0.005 : 0.5)
      );
    }),
  ).toBe(true);
}

async function expectEquivalentColor(locator: Locator, expected: string) {
  const actual = await locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  expectEquivalentColorValue(actual, expected);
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
        const panel = cardDetails(page, locale === 'fa' ? 'fa' : 'en');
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
        await expectEquivalentColor(
          panel.locator('.card-details-panel'),
          theme === 'dark' ? 'rgba(30, 34, 48, 0.8)' : 'rgba(255, 255, 255, 0.76)',
        );
        expectEquivalentColorValue(material.listFill, glass);
        expect(material.listBlur).toContain('blur(24px)');
        await status.click();
        const menu = panel.getByRole('listbox');
        await expect(menu).toBeInViewport({ ratio: 1 });
        await expect(menu.getByRole('option', { selected: true })).toHaveText(
          locale === 'fa' ? 'در دست انجام' : 'In Progress',
        );
        await page.keyboard.press('Escape');
        await expect(status).toBeFocused();
        if (width === 320) {
          await expectFullStatusLabel(
            panel.getByRole('button', {
              name: locale === 'fa' ? /^اولویت:/ : /^Priority:/,
            }),
          );
        }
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
  await page.goto('/sprint-board?mode=demo&theme=dark&task=101');
  await closeCardDetails(cardDetails(page));
  await page.getByRole('button', { name: 'In Progress actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Rename list', exact: true }).click();
  const rename = page.getByRole('dialog', { name: 'Rename list', exact: true });
  const name = 'In Progress — preparing the release and checking integration';
  await rename.getByLabel('List name').fill(name);
  await rename.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Implement real-time updates', exact: true }).click();
  const panel = cardDetails(page);
  const status = panel.getByRole('button', { name: 'Status', exact: true });
  await expect(status).toHaveText(name);
  await expect(status).toBeVisible();
  await status.click();
  const review = page.getByRole('option', { name: 'Review', exact: true });
  await expect(review).toBeVisible();
  await review.click();
  await expect(status).toHaveText('Review');
  await panel.getByRole('button', { name: 'Close card details' }).click();
  await expect(page.locator('[data-column-id="3"] [data-task-id="101"]')).toBeVisible();
});
