import { expect, test, type Locator } from '@playwright/test';

async function expectHeaderAlignment(columns: Locator) {
  const alignment = await columns.evaluate((node) => {
    const panel = node.closest('.sprint-app-main')?.querySelector('.sprint-topbar-panel');
    const firstList = [...node.querySelectorAll('.sprint-column')].find(
      (list) => list.getClientRects().length,
    );
    const content = node.closest('.sprint-board-content');
    if (!panel || !firstList || !content) throw new Error('Missing Sprint Board layout.');
    const header = panel.getBoundingClientRect();
    const list = firstList.getBoundingClientRect();
    const viewport = content.getBoundingClientRect();
    const rtl = getComputedStyle(node).direction === 'rtl';
    return {
      integratedToggle: Boolean(panel.querySelector('.sprint-navigation-toggle')),
      listOffset: rtl ? header.right - list.right : header.left - list.left,
      scrollEdgeOffset: rtl ? header.left - viewport.left : header.right - viewport.right,
    };
  });
  expect(alignment.integratedToggle).toBe(true);
  expect(alignment.listOffset).toBeCloseTo(0, 0);
  expect(alignment.scrollEdgeOffset).toBeCloseTo(0, 0);
}

async function sidebarAppearance(sidebar: Locator) {
  return sidebar.evaluate((node) => {
    const style = getComputedStyle(node);
    const link = node.querySelector('.sidebar-link');
    const label = node.querySelector('.sidebar-link__label');
    if (!link || !label) throw new Error('Expanded navigation must expose its labels.');
    return {
      x: node.getBoundingClientRect().x,
      width: node.clientWidth,
      height: node.clientHeight,
      background: style.backgroundColor,
      backdrop: style.backdropFilter,
      radius: style.borderRadius,
      collapsed: node.getAttribute('data-collapsed'),
      linkHeight: link.clientHeight,
      labelSize: getComputedStyle(label).fontSize,
    };
  });
}

for (const theme of ['light', 'dark']) {
  for (const locale of ['en', 'fa']) {
    test(`desktop navigation restores its appearance and icon rail (${theme}, ${locale})`, async ({
      page,
    }, info) => {
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.goto(`/sprint-board?mode=demo&theme=${theme}&lang=${locale}`);
      await page.evaluate(() => document.fonts.ready);
      const navigation = page.locator('.sprint-navigation-slot');
      const sidebar = navigation.locator('.floating-sidebar');
      const opener = page.locator('.sprint-navigation-toggle');
      await expect(sidebar).toBeVisible();
      await expect
        .poll(() =>
          sidebar
            .locator('.sidebar-link')
            .first()
            .evaluate((link) => link.clientHeight),
        )
        .toBe(44);
      await expectHeaderAlignment(page.locator('.sprint-columns'));
      const initial = await sidebarAppearance(sidebar);
      await page.locator('.sprint-navigation-close').click();
      await expect(opener).toBeFocused();
      await expect(opener).toHaveAttribute('aria-expanded', 'false');
      await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
      await expect.poll(() => navigation.evaluate((node) => node.clientWidth)).toBe(76);
      await expectHeaderAlignment(page.locator('.sprint-columns'));
      await expect(navigation).not.toHaveAttribute('inert');
      const active = navigation.getByRole('link', {
        name: locale === 'fa' ? 'برد اسپرینت' : 'Sprint Board',
        exact: true,
      });
      await expect(active).toBeVisible();
      await expect(active).toHaveAttribute('aria-current', 'page');
      await expect(navigation.locator('.sidebar-link__icon')).toHaveCount(7);
      await expect(navigation.locator('.sidebar-link__label')).toHaveCount(0);
      const railGeometry = await sidebar.evaluate((node) => {
        const bounds = node.getBoundingClientRect();
        const center = bounds.x + bounds.width / 2;
        return [
          ...node.querySelectorAll('.sidebar-link, .sidebar-workspace, .sidebar-profile'),
        ].map((control) => {
          const rectangle = control.getBoundingClientRect();
          return {
            offset: Math.abs(rectangle.x + rectangle.width / 2 - center),
            width: rectangle.width,
          };
        });
      });
      for (const control of railGeometry) {
        expect(control.offset).toBeLessThan(1);
        expect(control.width).toBeGreaterThanOrEqual(44);
      }
      await active.focus();
      await expect(page.getByRole('tooltip')).toHaveText(
        locale === 'fa' ? 'برد اسپرینت' : 'Sprint Board',
      );
      await navigation.locator('.sidebar-workspace').click();
      await expect(
        page.getByRole('menuitemradio', {
          name: locale === 'fa' ? 'اسپرینت ۹' : 'Sprint 9',
          checked: true,
        }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(navigation.locator('.sidebar-workspace')).toBeFocused();
      await navigation.locator('.sidebar-profile').click();
      await expect(
        page.getByRole('menuitem', { name: /View profile|مشاهدهٔ پروفایل/ }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(navigation.locator('.sidebar-profile')).toBeFocused();
      if (locale === 'en')
        await page.screenshot({ path: info.outputPath(`${theme}-icon-rail.png`), scale: 'css' });
      for (let cycle = 0; cycle < 2; cycle++) {
        await opener.focus();
        await opener.press('Space');
        await expect(opener).toHaveAttribute('aria-expanded', 'true');
        await expect.poll(() => sidebarAppearance(sidebar)).toEqual(initial);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(opener).toHaveAttribute('aria-expanded', 'false');
        await expect(opener).toBeFocused();
        await expect.poll(() => navigation.evaluate((node) => node.clientWidth)).toBe(76);
      }
      const railOpener = navigation.locator('.sprint-navigation-expand button');
      await railOpener.focus();
      await page.keyboard.press('Enter');
      await expect(opener).toBeFocused();
      await expect.poll(() => sidebarAppearance(sidebar)).toEqual(initial);
    });
  }
}

for (const theme of ['light', 'dark']) {
  test(`completed card titles keep the same readable text as unfinished tasks (${theme})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/sprint-board?mode=demo&theme=${theme}`);
    await expect(page.locator('.sprint-task-card[data-completed="true"]').first()).toBeVisible();
    const typography = await page.locator('.sprint-columns').evaluate((node) => {
      const title = node.querySelector(
        '.sprint-task-card:not([data-completed]) .sprint-task-card__title',
      );
      const heading = node.querySelector('.sprint-column > header h3');
      if (!title || !heading) throw new Error('Missing board typography');
      return {
        titleColor: getComputedStyle(title).color,
        titleSize: parseFloat(getComputedStyle(title).fontSize),
        headingSize: parseFloat(getComputedStyle(heading).fontSize),
        completedColors: [
          ...node.querySelectorAll(
            '.sprint-task-card[data-completed="true"] .sprint-task-card__title',
          ),
        ].map((element) => getComputedStyle(element).color),
      };
    });
    expect(typography.completedColors.length).toBeGreaterThan(0);
    for (const color of typography.completedColors) expect(color).toBe(typography.titleColor);
    expect(typography.titleSize).toBeGreaterThanOrEqual(16);
    expect(typography.headingSize).toBeGreaterThanOrEqual(14);
  });
}

test('columns share space up to their maximum width with or without the card modal', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const locale of ['en', 'fa']) {
    await page.setViewportSize({ width: 1920, height: 1000 });
    await page.goto(`/sprint-board?mode=demo&lang=${locale}&theme=dark`);
    for (const width of [1920, 1440, 1024, 768]) {
      await page.setViewportSize({ width, height: 1000 });
      await expectHeaderAlignment(page.locator('.sprint-columns'));
      const details = page.getByRole('dialog', {
        name: locale === 'fa' ? 'جزئیات کارت' : 'Card details',
        exact: true,
      });
      for (const detailsOpen of [false, true]) {
        if (detailsOpen) {
          await page.locator('[data-task-id="101"] .sprint-task-card__open').click();
          await expect(details).toBeVisible();
        }
        const geometry = await page.locator('.sprint-columns').evaluate((node) => {
          const style = getComputedStyle(node);
          const slots = [...node.querySelectorAll<HTMLElement>('.sprint-column-slot')];
          const add = node.querySelector('.sprint-add-list');
          if (!add) throw new Error('Board must retain its add-list action.');
          const available =
            node.clientWidth -
            parseFloat(style.paddingInlineStart) -
            parseFloat(style.paddingInlineEnd);
          const widthPerColumn =
            (available -
              add.getBoundingClientRect().width -
              parseFloat(style.columnGap) * slots.length) /
            slots.length;
          return {
            widthPerColumn,
            widths: slots.map((slot) => slot.getBoundingClientRect().width),
            cardWidths: slots.map((slot) => {
              const column = slot.querySelector('.sprint-column');
              const card = slot.querySelector('.sprint-task-card');
              if (!column || !card) throw new Error('Reference columns must contain cards.');
              const columnStyle = getComputedStyle(column);
              return {
                actual: card.getBoundingClientRect().width,
                expected:
                  column.clientWidth -
                  parseFloat(columnStyle.paddingInlineStart) -
                  parseFloat(columnStyle.paddingInlineEnd),
              };
            }),
            overflows: node.scrollWidth > node.clientWidth,
          };
        });
        const expected = Math.min(288, Math.max(260, geometry.widthPerColumn));
        for (const actual of geometry.widths) expect(Math.abs(actual - expected)).toBeLessThan(1);
        for (const card of geometry.cardWidths)
          expect(Math.abs(card.actual - card.expected)).toBeLessThan(1);
        expect(geometry.overflows).toBe(geometry.widthPerColumn < 260);
        if (width === 1440 && detailsOpen)
          await page.screenshot({
            path: test.info().outputPath(`reference-board-${locale}.png`),
            scale: 'css',
          });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
      }
      await page.keyboard.press('Escape');
      await expect(details).toBeHidden();
    }
  }
});

test('mobile drawer dismissal and responsive changes restore the inline desktop sidebar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('/sprint-board?mode=demo&theme=light');
  const navigation = page.locator('.sprint-navigation-slot');
  const opener = page.locator('.sprint-navigation-toggle');
  const drawer = page.getByRole('dialog', { name: 'Workspace', exact: true });
  await expect(navigation).toBeHidden();
  await expectHeaderAlignment(page.locator('.sprint-columns'));
  await opener.click();
  await expect(drawer.locator('.sidebar-link__label')).toHaveText([
    'Home',
    'My Boards',
    'Sprint Board',
    'Retrospective',
    'Burndown Chart',
    'Activity Logs',
    'Landing page',
  ]);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(drawer).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(drawer).toHaveCount(0);
  await expect(navigation.locator('.floating-sidebar')).toHaveAttribute('data-collapsed', 'false');
  await opener.click();
  await expect(navigation.locator('.floating-sidebar')).toHaveAttribute('data-collapsed', 'true');
  await page.setViewportSize({ width: 393, height: 852 });
  await expect(navigation).toBeHidden();
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('tablet overview text stays inside its surfaces behind the card modal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 768, height: 1000 });
  for (const theme of ['light', 'dark']) {
    for (const locale of ['en', 'fa']) {
      await page.goto(`/sprint-board?mode=demo&theme=${theme}&lang=${locale}&task=101`);
      await expect(
        page.getByRole('dialog', {
          name: locale === 'fa' ? 'جزئیات کارت' : 'Card details',
          exact: true,
        }),
      ).toBeVisible();
      const overflow = await page
        .locator('.sprint-board-heading, .sprint-metrics')
        .evaluateAll((surfaces) =>
          surfaces.flatMap((surface) => {
            const bounds = surface.getBoundingClientRect();
            const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
            const overflowing: string[] = [];
            while (walker.nextNode()) {
              const node = walker.currentNode;
              if (!node.textContent?.trim() || node.parentElement?.closest('.sr-only')) continue;
              const range = document.createRange();
              range.selectNodeContents(node);
              for (const rectangle of range.getClientRects()) {
                if (
                  rectangle.width &&
                  (rectangle.left < bounds.left - 1 || rectangle.right > bounds.right + 1)
                )
                  overflowing.push(node.textContent);
              }
            }
            return overflowing;
          }),
        );
      expect(overflow).toEqual([]);
      const summary = page.locator('.sprint-metrics');
      await expect(summary.getByText('45 / 56', { exact: true })).toHaveCount(0);
      await expect(summary.locator('[role="progressbar"]')).toHaveCount(3);
    }
  }
});

for (const locale of ['en', 'fa']) {
  test(`opening and closing card details holds the board and scroll in place (${locale})`, async ({
    page,
    isMobile,
  }) => {
    if (!isMobile) await page.setViewportSize({ width: 900, height: 650 });
    await page.goto(`/sprint-board?mode=demo&lang=${locale}`);
    const opener = page.getByRole('button', { name: 'Implement real-time updates', exact: true });
    if (isMobile) await opener.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    else await opener.scrollIntoViewIfNeeded();
    await page.evaluate(
      ({ isMobile, locale }) => {
        if (isMobile) return;
        document.querySelector('.sprint-columns')?.scrollBy(locale === 'fa' ? -48 : 48, 0);
      },
      { isMobile, locale },
    );
    await expect(opener).toBeInViewport();
    const snapshot = () =>
      page.evaluate(() => ({
        pageScroll: [window.scrollX, window.scrollY],
        board: [
          ...document.querySelectorAll(
            '.sprint-board-workspace, .sprint-navigation-slot, .sprint-columns, .sprint-column-slot, .sprint-column',
          ),
        ].map((node) => ({
          box: node.getBoundingClientRect().toJSON(),
          scroll: [node.scrollLeft, node.scrollTop],
          size: [node.scrollWidth, node.scrollHeight],
        })),
      }));
    const before = await snapshot();
    if (isMobile) expect(before.pageScroll[1]).toBeGreaterThan(0);
    else expect(before.board.some(({ scroll }) => scroll[0] !== 0)).toBe(true);

    if (isMobile) await opener.tap();
    else await opener.press('Enter');
    const details = page.getByRole('dialog', {
      name: locale === 'fa' ? 'جزئیات کارت' : 'Card details',
      exact: true,
    });
    await expect(details).toBeVisible();
    await expect(details).toHaveAttribute('dir', locale === 'fa' ? 'rtl' : 'ltr');
    const panel = details.locator('.card-details-panel');
    const bounds = await panel.boundingBox();
    const viewport = page.viewportSize();
    if (!bounds || !viewport) throw new Error('The card modal must have viewport geometry.');
    expect(bounds.x + bounds.width / 2).toBeCloseTo(viewport.width / 2, 0);
    // Tall card chrome can sit slightly below the geometric center while remaining centered.
    expect(Math.abs(bounds.y + bounds.height / 2 - viewport.height / 2)).toBeLessThan(40);
    expect(await panel.evaluate((node) => node.getAnimations().length)).toBe(0);
    expect(await snapshot()).toEqual(before);

    if (isMobile) {
      await details
        .getByRole('button', {
          name: locale === 'fa' ? 'بستن جزئیات کارت' : 'Close card details',
          exact: true,
        })
        .tap();
    } else {
      await page.keyboard.press('Escape');
    }
    await expect(details).toBeHidden();
    await expect(opener).toBeFocused();
    expect(await snapshot()).toEqual(before);
  });
}
