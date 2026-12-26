import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { burndownReport, csvBytes, installBurndownMocks, months } from './burndown-mocks';
import { installCatalogMocks, loginToCatalog } from './catalog-mocks';
import { installRetroMocks, retroFixture } from './retrospective-mocks';
import { selectWorkspaceSprint, showSprintPicker, workspaceSprintPicker } from './sprint-selector';

async function chooseDate(page: Page, picker: RegExp, dateName: string) {
  const button = page.getByRole('button', { name: picker });
  await button.click();
  const popup = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('grid') })
    .last();
  await popup.getByRole('button', { name: dateName, exact: true }).click();
  await popup.getByRole('button', { name: 'Apply', exact: true }).click();
}

function editor(page: Page) {
  const effort = page.locator('.burndown-daily-effort');
  return {
    effort,
    done: effort.getByRole('textbox', { name: 'Done', exact: true }),
    estimated: effort.getByRole('textbox', { name: 'Estimated', exact: true }),
    description: effort.getByRole('textbox', { name: 'Description' }),
    add: effort.getByRole('button', { name: 'Record Daily Log' }),
    update: effort.getByRole('button', { name: 'Update Daily Log' }),
  };
}

test.use({ timezoneId: 'America/Los_Angeles' });

test('workspace pages share inclusive dates and the server current sprint across navigation', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const catalog = await installCatalogMocks(page);
  const retrospective = { ...retroFixture(2), sprint_date: '2026-01-03' };
  await installRetroMocks(page, catalog, [retrospective]);
  const fixture = await installBurndownMocks(page, catalog);
  fixture.currentSprint = 2;
  fixture.periods.set(1, {
    start_at: '2025-12-30T00:00:00Z',
    end_at: '2026-01-01T00:00:00Z',
    start_date: '2025-12-30',
    end_date: '2025-12-31',
    duration_days: 2,
  });
  fixture.periods.set(2, {
    start_at: '2026-01-01T03:30:00+03:30',
    end_at: '2026-01-03T00:00:00Z',
    start_date: '2026-01-01',
    end_date: '2026-01-02',
    duration_days: 2,
  });
  fixture.periods.set(3, {
    start_at: '2026-01-03T00:00:00Z',
    end_at: '2026-01-05T00:00:00Z',
    start_date: '2026-01-03',
    end_date: '2026-01-04',
    duration_days: 2,
  });
  fixture.entries.set(2, [
    burndownReport(7, { report_date: '2026-01-02', done: 2, description: 'Current sprint report' }),
  ]);
  await loginToCatalog(page, '/boards/21?lang=en');
  await expect(page).toHaveURL('/boards/21?lang=en&sprint=2');
  const range = page.locator('.sprint-calendar-range');
  const active = page.locator('#sprint-workspace dl').getByText('Current sprint', { exact: true });
  await open('/boards/21/info', 2);
  await expect(range).toHaveText(/Jan 1\s*–\s*2, 2026/);
  await expect(active).toBeVisible();

  async function open(path: string, sprint: number) {
    const link = page
      .locator('.sprint-sidebar')
      .getByRole('link')
      .and(page.locator(`a[href^="${path}?"]`));
    const more = page
      .getByRole('navigation', { name: 'Mobile navigation' })
      .getByRole('button', { name: 'More', exact: true });
    if ((await more.isVisible()) && !(await link.isVisible())) await more.click();
    const current = sprint === fixture.currentSprint ? ' · Current sprint' : ' · Historical sprint';
    await expect(workspaceSprintPicker(page)).toHaveAccessibleName(
      `Select sprint · Software Engineering · Sprint ${sprint}${current}`,
    );
    await link.click();
  }

  await open('/boards/21/retrospective', 2);
  await expect(range).toHaveText(/Jan 1\s*–\s*2, 2026/);
  await expect(page.locator('time[datetime="2026-01-03"]')).toHaveText('Jan 3, 2026');
  const retrospectiveDate = await page
    .locator('.retro-sprint-date')
    .filter({ has: range })
    .boundingBox();
  await open('/boards/21/burndown', 2);
  const burndownDateChip = page.locator('.burndown-api-sprint-details .burndown-date-field');
  await expect(burndownDateChip.locator('.sprint-calendar-range')).toHaveText(
    /Jan 1\s*–\s*2, 2026/,
  );
  const burndownDate = await burndownDateChip.boundingBox();
  if (!retrospectiveDate || !burndownDate) throw new Error('Expected both sprint date rectangles');
  expect(retrospectiveDate.x + retrospectiveDate.width).toBeCloseTo(
    burndownDate.x + burndownDate.width,
  );
  expect(retrospectiveDate.y).toBeCloseTo(burndownDate.y);
  const chart = page.getByRole('figure', { name: 'Reported daily effort' });
  await expect(chart.getByText('Day 2 · Jan 2', { exact: true })).toBeVisible();
  await expect(
    page
      .locator('.burndown-contribution-log')
      .getByText('Current sprint report')
      .filter({ visible: true }),
  ).toBeVisible();

  await selectWorkspaceSprint(page, 1);
  await expect(range).toHaveText(/Dec 30\s*–\s*31, 2025/);
  await expect(page.getByText('Current sprint report')).toHaveCount(0);
  await open('/boards/21/retrospective', 1);
  await expect(range).toHaveText(/Dec 30\s*–\s*31, 2025/);
  await open('/boards/21/info', 1);
  await expect(range).toHaveText(/Dec 30\s*–\s*31, 2025/);
  await expect(active).toHaveCount(0);

  await showSprintPicker(page);
  await page.getByRole('button', { name: 'Next sprint' }).click();
  await showSprintPicker(page);
  await expect(page.getByRole('button', { name: 'Next sprint' })).toBeDisabled();
  fixture.currentSprint = 3;
  await page.reload();
  await showSprintPicker(page);
  await expect(page.getByRole('button', { name: 'Next sprint' })).toBeEnabled();
  await selectWorkspaceSprint(page, 3);
  await expect(range).toHaveText(/Jan 3\s*–\s*4, 2026/);
  await expect(active).toBeVisible();
  await open('/boards/21/burndown', 3);
  await expect(range).toHaveText(/Jan 3\s*–\s*4, 2026/);
  expect(fixture.requests.map(({ query, path }) => [path, query.sprint_number])).toEqual([
    ['/api/burndown/boards/21/', '2'],
    ['/api/burndown/boards/21/', '1'],
    ['/api/burndown/boards/21/', '3'],
  ]);
});

test('burndown shows authoritative totals, filters reported effort, edits own report and preserves CSV bytes', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  const catalog = await installCatalogMocks(page);
  const fixture = await installBurndownMocks(page, catalog);
  fixture.entries.set(3, [
    burndownReport(20, {
      report_date: '2026-11-24',
      member_id: 700,
      member_name: 'Unassigned member',
      done: 0,
      description: 'صفر',
    }),
    burndownReport(21, {
      report_date: '2026-11-26',
      member_id: 700,
      member_name: 'Unassigned member',
      estimated: 4,
    }),
  ]);
  await loginToCatalog(page, '/boards/21/burndown?lang=en&theme=dark');
  await expect(page).toHaveURL('/boards/21/burndown?lang=en&theme=dark&sprint=3');
  const chart = page.getByRole('figure', { name: 'Reported daily effort' });
  const summary = page.getByRole('region', { name: 'Committed Points' });
  await expect(summary).toContainText('37.5%');
  await expect(summary).toContainText('38.1%');
  await expect(summary).toContainText('5 tasks left');
  await page.getByText('Active sprint cards', { exact: true }).click();
  await expect(page.getByText('Server snapshot card')).toBeVisible();
  await expect(chart.getByText('Day 1 · Nov 21', { exact: true })).toBeVisible();
  await chart.getByRole('button', { name: 'View chart data' }).click();
  await expect(chart.getByRole('row', { name: 'Nov 24, 2026 Not observed 0' })).toBeVisible();
  await expect(
    chart.getByRole('row', { name: 'Nov 25, 2026 Not observed Not observed' }),
  ).toBeVisible();
  await expect(chart.locator('[data-series="ideal"]')).toHaveCount(0);
  const dateButton = chart.getByRole('button', { name: 'Nov 24, 2026' });
  if (isMobile) await dateButton.tap();
  else await dateButton.click();
  await expect(chart.getByRole('status')).toContainText('Done 0');
  await dateButton.focus();
  await page.keyboard.press('ArrowRight');
  await expect(chart.getByRole('status')).toContainText('Done Not observed');

  const log = page.locator('.burndown-contribution-log');
  await log.getByRole('button', { name: 'Filter Member' }).click();
  await page.getByRole('option', { name: 'Unassigned member' }).click();
  await expect
    .poll(() => fixture.requests.at(-1)?.query)
    .toEqual({ sprint_number: '3', member_id: '700' });
  await expect(log.getByText('صفر').filter({ visible: true })).toBeVisible();
  await expect(summary).toContainText('38.1%');
  const { effort, done, estimated, description, add, update } = editor(page);
  await done.fill('-1');
  await add.click();
  await expect(effort.getByRole('alert')).toContainText('whole nonnegative numbers');
  expect(fixture.writes).toEqual([]);
  await done.fill('0');
  await estimated.fill('6');
  await description.fill('Owner report · گزارش');
  fixture.failNextWrite = true;
  await add.click();
  await expect(effort.getByRole('alert')).toContainText('Check the submitted values');
  await expect(description).toHaveValue('Owner report · گزارش');
  await add.click();
  await expect(update).toBeVisible();
  expect(fixture.writes[0]).toEqual({
    status: 201,
    body: { report_date: months.today, estimated: 6, done: 0, description: 'Owner report · گزارش' },
  });
  await expect(log.getByText('Owner report · گزارش')).toHaveCount(0);
  await chooseDate(page, /^Date ·/, 'Tuesday, November 24, 2026');
  await expect(add).toBeVisible();
  await chooseDate(page, /^Date ·/, 'Wednesday, November 25, 2026');
  await expect(estimated).toHaveValue('6');
  await expect(done).toHaveValue('0');
  await expect(description).toHaveValue('Owner report · گزارش');
  await estimated.fill('');
  await description.fill('');
  await update.click();
  await expect(page.getByText('Report saved.', { exact: true })).toBeVisible();
  expect(fixture.writes.at(-1)).toEqual({
    status: 200,
    body: { report_date: months.today, estimated: null, description: '' },
  });

  // Inclusive equal dates retain the report at the boundary. Reversed dates stay local.
  const allDates = log.getByRole('button', { name: 'All Dates' });
  await allDates.focus();
  await page.keyboard.press('Enter');
  const dateFilters = page.getByRole('dialog', { name: 'Filter dates', exact: true });
  await expect(dateFilters).toBeVisible();
  await chooseDate(page, /^From date ·/, 'Thursday, November 26, 2026');
  await chooseDate(page, /^To date ·/, 'Tuesday, November 24, 2026');
  await dateFilters.getByRole('button', { name: 'Apply filters' }).click();
  await expect(dateFilters.getByRole('alert')).toContainText(
    'The start date must be on or before the end date.',
  );
  await chooseDate(page, /^From date ·/, 'Tuesday, November 24, 2026');
  await dateFilters.getByRole('button', { name: 'Apply filters' }).click();
  await expect
    .poll(() => fixture.requests.at(-1)?.query)
    .toEqual({
      sprint_number: '3',
      member_id: '700',
      date_from: '2026-11-24',
      date_to: '2026-11-24',
    });
  await expect(log.getByText('صفر').filter({ visible: true })).toBeVisible();
  const downloadCsv = page.getByRole('button', { name: 'Download CSV' });
  const downloadTooltip = page.getByRole('tooltip').filter({ hasText: 'Download CSV' });
  if (!isMobile) {
    await downloadCsv.hover();
    await expect(downloadTooltip).toBeVisible();
    await log.getByRole('heading').hover();
    await expect(downloadTooltip).toBeHidden();
  }
  await downloadCsv.focus();
  await expect(downloadTooltip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(downloadTooltip).toBeHidden();
  fixture.deniedExport = true;
  await downloadCsv.click();
  await expect(page.getByRole('alert')).toContainText('CSV download failed.');
  fixture.deniedExport = false;
  fixture.expireNext = true;
  const previousToken = catalog.access;
  const downloaded = page.waitForEvent('download');
  await downloadCsv.click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe('burndown-21-sprint-3.csv');
  expect(await readFile(await file.path())).toEqual(csvBytes);
  expect(catalog.access).not.toBe(previousToken);
  expect(fixture.requests.at(-1)).toMatchObject({
    method: 'GET',
    path: '/api/burndown/boards/21/export.csv',
    query: { sprint_number: '3', member_id: '700', date_from: '2026-11-24', date_to: '2026-11-24' },
  });
  await log.getByRole('button', { name: /^Filter dates ·/ }).click();
  await dateFilters.getByRole('button', { name: 'Clear dates' }).click();
  await expect(allDates).toBeFocused();
  await expect(log.getByRole('button', { name: 'Filter Member' })).toHaveText('Unassigned member');
  await expect(
    log.getByText('Nov 26, 2026', { exact: true }).filter({ visible: true }),
  ).toBeVisible();
});

test('admin retains authoring while disabled and can retry reads after a confirmed write', async ({
  page,
}) => {
  const catalog = await installCatalogMocks(page, 701);
  const fixture = await installBurndownMocks(page, catalog, 701);
  await loginToCatalog(page, '/boards/21/burndown?sprint=3');
  const access = page.getByRole('button', { name: 'Sprint access' });
  await access.click();
  await page.getByRole('option', { name: 'Disabled', exact: true }).click();
  await expect(access).toHaveText('Disabled');
  expect(fixture.requests.find(({ method }) => method === 'PATCH')?.body).toEqual({
    sprint_number: 3,
    access_state: 'disabled',
  });
  expect(fixture.access.get(2)).toBeUndefined();
  const { done, add, update } = editor(page);
  await done.fill('4');
  fixture.failReadAfterWrite = true;
  await add.click();
  await expect(
    page.getByText('The change was saved. The latest data could not be loaded.'),
  ).toBeVisible();
  await expect(done).toHaveValue('4');
  await expect(update).toBeDisabled();
  expect(fixture.writes).toHaveLength(1);
  fixture.failReadAfterWrite = false;
  fixture.readFailures.delete(3);
  await page.getByRole('button', { name: 'Retry', exact: true }).first().click();
  await expect(update).toBeEnabled();
  expect(fixture.writes).toHaveLength(1);

  await selectWorkspaceSprint(page, 2);
  await expect(access).toHaveText('Editable');
  await page.goBack();
  await expect(access).toHaveText('Disabled');
  await page.reload();
  await expect(access).toHaveText('Disabled');
});

test('member reads view-only, sees denial when disabled, and can recover from malformed data', async ({
  page,
}) => {
  const catalog = await installCatalogMocks(page, 700);
  const fixture = await installBurndownMocks(page, catalog, 700);
  fixture.access.set(2, 'disabled');
  fixture.access.set(3, 'view_only');
  fixture.serverToday = '2026-11-20';
  await loginToCatalog(page, '/boards/21/burndown?sprint=3');
  await expect(page.locator('.burndown-api > header').getByText('View only')).toBeVisible();
  await expect(page.getByText('Day 0 of 8', { exact: true })).toBeVisible();
  await expect(editor(page).done).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Sprint access' })).toHaveCount(0);
  await selectWorkspaceSprint(page, 2);
  await expect(page.getByRole('alert')).toContainText('You don’t have permission');
  await expect(page.getByRole('figure')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download CSV' })).toHaveCount(0);

  fixture.access.set(2, 'editable');
  fixture.badResponse = true;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('alert')).toContainText('The server returned unexpected data.');
  fixture.badResponse = false;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(editor(page).add).toBeEnabled();
});

test('sprint changes abandon delayed reads and isolate a late report write', async ({ page }) => {
  const catalog = await installCatalogMocks(page);
  const fixture = await installBurndownMocks(page, catalog);
  fixture.entries.set(2, [burndownReport(2, { description: 'Historical report' })]);
  let releaseRead = () => {};
  fixture.delays.set(
    2,
    new Promise<void>((resolve) => {
      releaseRead = resolve;
    }),
  );
  await loginToCatalog(page, '/boards/21/burndown?sprint=2');
  await expect(page.getByText('Loading...', { exact: true })).toBeVisible();
  await selectWorkspaceSprint(page, 3);
  const { description, add } = editor(page);
  await expect(add).toBeVisible();
  releaseRead();
  await expect(description).toHaveValue('');
  await description.fill('Sprint 3 saved while navigating');
  let releaseWrite = () => {};
  fixture.delayWrite = new Promise<void>((resolve) => {
    releaseWrite = resolve;
  });
  await add.click();
  await expect
    .poll(() => fixture.requests.filter(({ method }) => method === 'POST').length)
    .toBe(1);
  await selectWorkspaceSprint(page, 2);
  await expect(description).toHaveValue('Historical report');
  await description.fill('Sprint 2 unsaved');
  releaseWrite();
  await expect.poll(() => fixture.writes.length).toBe(1);
  await expect(description).toHaveValue('Sprint 2 unsaved');
  await page.goBack();
  await expect(description).toHaveValue('Sprint 3 saved while navigating');
});

test('logout and another login discard a pending report write and the former draft', async ({
  page,
  isMobile,
}) => {
  const catalog = await installCatalogMocks(page);
  const old = await installBurndownMocks(page, catalog);
  await loginToCatalog(page, '/boards/21/burndown?sprint=3');
  const { description, add } = editor(page);
  await expect(add).toBeEnabled();
  let finish = () => {};
  old.delayWrite = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await description.fill('Previous account pending write');
  await add.click();
  await expect.poll(() => old.requests.filter(({ method }) => method === 'POST').length).toBe(1);
  try {
    if (isMobile)
      await page
        .getByRole('navigation', { name: 'Mobile navigation' })
        .getByRole('button', { name: 'More' })
        .click();
    await page
      .locator('.sprint-sidebar')
      .getByRole('button', { name: 'Profile menu', exact: true })
      .click();
    await page.getByRole('menuitem', { name: 'Log out', exact: true }).click();
    await expect(page).toHaveURL(/\/login\?returnTo=/);
    await expect.poll(() => catalog.requests.includes('/api/accounts/logout/')).toBe(true);
    const nextAccount = await installCatalogMocks(page, 700);
    const next = await installBurndownMocks(page, nextAccount, 700);
    next.entries.set(3, [
      burndownReport(703, {
        member_id: 700,
        member_name: 'Unassigned member',
        description: 'Current account saved report',
      }),
    ]);
    await loginToCatalog(page, '/boards/21/burndown?sprint=3');
    await expect(description).toHaveValue('Current account saved report');
    finish();
    await expect.poll(() => old.writes.length).toBe(1);
    await expect(description).toHaveValue('Current account saved report');
    await expect(page.getByText('Previous account pending write')).toHaveCount(0);
    expect(next.writes).toEqual([]);
  } finally {
    finish();
  }
});
