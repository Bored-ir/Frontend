import { expect, type Locator, type Page } from '@playwright/test';

export function cardDetails(page: Page, locale: 'en' | 'fa' = 'en') {
  return page.getByRole('dialog', {
    name: locale === 'fa' ? 'جزئیات کارت' : 'Card details',
    exact: true,
  });
}

export function closeCardDetails(panel: Locator) {
  return panel
    .getByRole('button', { name: /Close card details|بستن جزئیات کارت/ })
    .click({ force: true });
}

export function boardTask(page: Page, name: string | RegExp) {
  return page
    .locator('.sprint-columns')
    .getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
}

/** Card details can cover the board; close it first so the task click is not swallowed. */
export async function openBoardTask(page: Page, name: string | RegExp) {
  const openDetails = cardDetails(page);
  if (await openDetails.isVisible().catch(() => false)) {
    await closeCardDetails(openDetails);
    await expect(openDetails).toHaveCount(0);
  }
  // Mobile Ctrl+K leaves search expanded; Escape blurs the field but does not collapse it.
  const searchToggle = page.getByRole('button', { name: /Toggle search|نمایش جست‌وجو/ });
  if (
    (await searchToggle.isVisible().catch(() => false)) &&
    (await searchToggle.getAttribute('aria-expanded')) === 'true'
  ) {
    await searchToggle.click();
  }
  const task = boardTask(page, name);
  // Match sprint-layout: center the opener, then tap on coarse pointers (Pixel project).
  await task.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await expect(task).toBeInViewport();
  const coarsePointer = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (coarsePointer) await task.tap();
  else await task.click();
  await expect(cardDetails(page)).toBeVisible();
}

export async function fillComment(panel: Locator, text: string) {
  const section = panel.getByRole('region', { name: 'Comments and activity' });
  const editor = section.getByRole('textbox', { name: 'New comment' });
  await editor.click();
  const markdownToggle = section.getByRole('button', { name: 'Markdown mode' });
  if (await markdownToggle.isVisible().catch(() => false)) {
    await markdownToggle.click();
  }
  const field = section.getByRole('textbox', { name: 'New comment' });
  await field.fill(text);
  await expectCommentValue(field, text);
}

async function expectCommentValue(editor: Locator, text: string) {
  await editor.evaluate((node, value) => {
    if (node instanceof HTMLTextAreaElement) {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(node, value);
      node.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    node.textContent = value;
    node.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }, text);
}

export async function saveComment(panel: Locator) {
  await panel
    .getByRole('region', { name: 'Comments and activity' })
    .getByRole('button', { name: 'Save', exact: true })
    .click();
}

export async function openBoardSearch(page: Page, isMobile: boolean) {
  const search = page.getByRole('searchbox', {
    name: /Search board tasks|Search task titles|جست‌وجوی/,
  });
  if (isMobile) {
    if (!(await search.isVisible().catch(() => false))) {
      await page
        .getByRole('button', { name: /Toggle search|نمایش جست‌وجو/ })
        .click({ force: true });
      await expect(search).toBeVisible();
    }
  } else if (!(await search.isVisible().catch(() => false))) {
    await page.keyboard.press('Control+k');
  }
  await search.click({ force: true });
  return search;
}
