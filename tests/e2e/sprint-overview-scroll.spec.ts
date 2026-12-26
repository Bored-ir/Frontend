import { expect, test, type Page } from '@playwright/test';

const boardUrl = '/sprint-board?mode=demo&lang=en&theme=dark';
const columnsSelector = '.sprint-columns';

async function boardGeometry(page: Page) {
  return page.locator(columnsSelector).evaluate((columns) => {
    const card = columns.querySelector('.sprint-sortable-task .sprint-task-card');
    const cardBounds = card?.getBoundingClientRect();
    return {
      top: columns.getBoundingClientRect().top + window.scrollY,
      height: columns.clientHeight,
      cardHeight: cardBounds?.height,
      cardWidth: cardBounds?.width,
    };
  });
}

async function observeFold(page: Page) {
  // Record the start of the CSS transition in the browser, before waiting for the settled layout.
  await page.locator('.sprint-summary-fold').evaluate((fold) => {
    fold.removeAttribute('data-board-top-at-transition');
    fold.addEventListener('transitionstart', (event) => {
      if (
        event.target === fold &&
        (event as TransitionEvent).propertyName === 'grid-template-rows'
      ) {
        const columns = document.querySelector('.sprint-columns');
        if (columns) {
          fold.setAttribute(
            'data-board-top-at-transition',
            String(columns.getBoundingClientRect().top + window.scrollY),
          );
        }
      }
    });
  });
}

test('wheel folds the overview immediately and restores it only at the top on desktop and tablet', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Touch scrolling is covered separately.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const width of [1440, 834]) {
    await test.step(`${width}px viewport`, async () => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(boardUrl);
      await page.evaluate(() => document.fonts.ready);
      const content = page.locator('.sprint-board-content');
      const heading = page.getByRole('heading', { name: 'Sprint 09 ACTIVE', exact: true });
      const fold = page.locator('.sprint-summary-fold');
      const capacity = page.getByRole('progressbar', {
        name: 'Story points & capacity',
        exact: true,
        includeHidden: true,
      });
      await expect(heading).toBeInViewport();
      await expect(fold.getByText('Story points & capacity', { exact: true })).toHaveCount(0);
      await expect(fold.getByText('45 / 56', { exact: true })).toHaveCount(0);
      await expect(capacity).toHaveCount(0);
      await expect(fold.locator('.sprint-metrics').getByRole('progressbar')).toHaveCount(3);
      await expect(
        fold.locator('.sprint-metrics .sprint-metric + .sprint-metric').first(),
      ).toHaveCSS('border-block-start-width', '1px');
      const expanded = await boardGeometry(page);
      await page.mouse.move(width / 2, 230);
      await page.mouse.wheel(20, 0);
      await expect(content).toHaveAttribute('data-overview-collapsed', 'false');

      await observeFold(page);
      await page.mouse.wheel(0, 1);
      await expect(content).toHaveAttribute('data-overview-collapsed', 'true');
      await expect(fold).toHaveAttribute('data-board-top-at-transition', /\d/);
      const startTop = Number(await fold.getAttribute('data-board-top-at-transition'));
      await expect(fold).toHaveCSS('height', '0px');
      expect(await fold.evaluate((node) => getComputedStyle(node).overflowClipMargin)).not.toBe(
        '4px',
      );
      const collapsed = await boardGeometry(page);
      expect(collapsed.top).toBeLessThan(startTop);
      expect(startTop).toBeLessThanOrEqual(expanded.top);
      expect(expanded.top - collapsed.top).toBeGreaterThan(200);
      expect(collapsed.height - expanded.height).toBeCloseTo(expanded.top - collapsed.top, 0);
      expect(collapsed.cardHeight).toBeCloseTo(expanded.cardHeight ?? 0, 2);
      expect(collapsed.cardWidth).toBeCloseTo(expanded.cardWidth ?? 0, 2);
      const titleFold = page.locator('.sprint-heading-copy-fold');
      await expect(titleFold).toHaveCSS('height', '0px');
      await expect(titleFold).toHaveAttribute('inert', '');
      await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sort tasks', exact: true })).toBeVisible();

      for (const deltaY of [-20, 20, -20, 20]) {
        await content.dispatchEvent('wheel', { deltaY });
      }
      await expect(content).toHaveAttribute('data-overview-collapsed', 'true');
      const columns = page.locator(columnsSelector);
      const scrollTop = () => columns.evaluate((node) => node.scrollTop);
      await page.mouse.move(width / 2, 500);
      await page.mouse.wheel(0, 2);
      await expect.poll(scrollTop).toBeGreaterThan(0);
      await page.mouse.wheel(0, -2);
      await expect.poll(scrollTop).toBe(0);
      await expect(content).toHaveAttribute('data-overview-collapsed', 'true');

      await page.mouse.wheel(0, 160);
      await expect.poll(scrollTop).toBeGreaterThan(100);
      const scrolled = await scrollTop();
      await page.mouse.wheel(0, -45);
      await expect.poll(scrollTop).toBeLessThan(scrolled);
      expect(await scrollTop()).toBeGreaterThan(0);
      await expect(content).toHaveAttribute('data-overview-collapsed', 'true');
      await page.mouse.wheel(0, -500);
      await expect.poll(scrollTop).toBe(0);
      await expect(content).toHaveAttribute('data-overview-collapsed', 'false');
      await expect(heading).toBeInViewport();
      await expect
        .poll(async () => {
          const current = await boardGeometry(page);
          return {
            ...current,
            cardHeight: current.cardHeight?.toFixed(2),
            cardWidth: current.cardWidth?.toFixed(2),
          };
        })
        .toEqual({
          ...expanded,
          cardHeight: expanded.cardHeight?.toFixed(2),
          cardWidth: expanded.cardWidth?.toFixed(2),
        });
    });
  }
});

test('touch scrolling folds the overview and restores it at the top of the mobile page', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'This flow uses the mobile touch context.');
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto(boardUrl);
  const heading = page.getByRole('heading', { name: 'Sprint 09 ACTIVE', exact: true });
  const content = page.locator('.sprint-board-content');
  const fold = page.locator('.sprint-summary-fold');
  await expect(heading).toBeInViewport();
  await page.getByRole('button', { name: 'Sprint details' }).click();
  await expect(fold.getByText('Story points & capacity', { exact: true })).toHaveCount(0);
  await expect(fold.getByText('45 / 56', { exact: true })).toHaveCount(0);
  await expect(fold.getByText('Workload', { exact: true })).toHaveCount(0);
  await expect(fold.locator('.sprint-mobile-grid').getByRole('progressbar')).toHaveCount(3);
  await expect(
    page.getByRole('progressbar', {
      name: 'Story points & capacity',
      exact: true,
      includeHidden: true,
    }),
  ).toHaveCount(0);
  const expanded = await boardGeometry(page);
  const session = await page.context().newCDPSession(page);
  const scrollTop = () => page.evaluate(() => window.scrollY);

  async function swipe(from: number, to: number) {
    const x = 230;
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y: from }],
    });
    for (let step = 1; step <= 4; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: from + ((to - from) * step) / 4 }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  async function swipeAndSettle(from: number, to: number) {
    await swipe(from, to);
    let previous = await scrollTop();
    let stableSamples = 0;
    await expect
      .poll(
        async () => {
          const current = await scrollTop();
          if (current === previous) stableSamples += 1;
          else {
            previous = current;
            stableSamples = 0;
          }
          return stableSamples;
        },
        { intervals: [100] },
      )
      .toBeGreaterThanOrEqual(5);
  }

  await swipe(540, 500);
  await expect(fold).toHaveCSS('height', '0px');
  const collapsed = await boardGeometry(page);
  expect(expanded.top - collapsed.top).toBeGreaterThan(300);
  expect(collapsed.cardHeight).toBe(expanded.cardHeight);
  expect(collapsed.cardWidth).toBe(expanded.cardWidth);
  await expect(page.getByRole('navigation', { name: 'Task statuses' })).toBeInViewport();
  await swipeAndSettle(620, 400);
  await expect.poll(scrollTop).toBeGreaterThan(120);
  const scrolled = await scrollTop();
  await swipeAndSettle(400, 440);
  await expect.poll(scrollTop).toBeLessThan(scrolled);
  expect(await scrollTop()).toBeGreaterThan(0);
  await expect(content).toHaveAttribute('data-overview-collapsed', 'true');
  await swipeAndSettle(320, 760);
  await expect.poll(scrollTop).toBe(0);
  await expect(heading).toBeInViewport();
  await expect.poll(() => boardGeometry(page)).toEqual(expanded);
  await session.detach();
});

test('reduced motion folds and restores the overview with the board keyboard controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(boardUrl);
  const columns = page.getByRole('region', { name: 'Sprint board lists', exact: true });
  const content = page.locator('.sprint-board-content');
  const fold = page.locator('.sprint-summary-fold');
  await expect(fold).toHaveCSS('transition-duration', '0s');
  await columns.evaluate((node) => node.focus({ preventScroll: true }));
  await page.keyboard.press('PageDown');
  await expect(content).toHaveAttribute('data-overview-collapsed', 'true');
  await expect(fold).toHaveCSS('height', '0px');
  const scrollPosition = () => columns.evaluate((node) => Math.max(window.scrollY, node.scrollTop));
  await expect.poll(scrollPosition).toBeGreaterThan(0);
  await page.keyboard.press('Home');
  await expect(content).toHaveAttribute('data-overview-collapsed', 'false');
  await expect(
    page.getByRole('heading', { name: 'Sprint 09 ACTIVE', exact: true }),
  ).toBeInViewport();
  await expect.poll(scrollPosition).toBe(0);
  await expect(columns).toBeFocused();
});
