import { expect, type Page } from '@playwright/test';
import {
  accessInput,
  burndownFilters,
  reportInput,
  type Burndown,
  type BurndownAccess,
  type BurndownReport,
} from '../../src/features/burndown/api/burndown-schemas';
import { testStatus } from '../../src/features/boards/api/board-test-fixtures';

export const months = { start: '2026-11-21', today: '2026-11-25', end: '2026-11-28' };
const defaultPeriod = {
  start_date: months.start,
  end_date: months.end,
  start_at: `${months.start}T00:00:00Z`,
  end_at: '2026-11-29T00:00:00Z',
  duration_days: 8,
};
const members = [
  { id: 1, display_name: 'Board owner' },
  { id: 700, display_name: 'Unassigned member' },
  { id: 701, display_name: 'Another roster member' },
];
export const csvBytes = Buffer.from(
  '\ufeffDate,Member,Estimated,Done,Description\r\n2026-11-24,Unassigned member,,0,صفر\r\n',
);

export function burndownReport(id: number, fields: Partial<BurndownReport> = {}): BurndownReport {
  return {
    id,
    report_date: months.today,
    member_id: 1,
    member_name: 'Board owner',
    estimated: null,
    done: null,
    description: '',
    ...fields,
  };
}

export async function installBurndownMocks(page: Page, catalog: { access: string }, account = 1) {
  const state = {
    requests: [] as Array<{
      method: string;
      path: string;
      query: Record<string, string>;
      body: unknown;
    }>,
    writes: [] as Array<{ status: number; body: unknown }>,
    entries: new Map<number, BurndownReport[]>(),
    access: new Map<number, BurndownAccess>(),
    readFailures: new Map<number, number>(),
    delays: new Map<number, Promise<void>>(),
    periods: new Map<number, typeof defaultPeriod>(),
    currentSprint: 3,
    badResponse: false,
    deniedExport: false,
    expireNext: false,
    failNextWrite: false,
    failReadAfterWrite: false,
    delayWrite: null as Promise<void> | null,
    serverToday: months.today,
  };
  const admin = account === 1 || account === 701;
  let id = 100;
  await page.route('**/api/boards/21/status/**', (route) => {
    const query = new URL(route.request().url()).searchParams;
    const sprint = Number(query.get('sprint_number') ?? state.currentSprint);
    const period = state.periods.get(sprint) ?? defaultPeriod;
    return route.fulfill({
      json: {
        ...testStatus,
        board_id: 21,
        sprint_number: sprint,
        calculated_current_sprint_number: state.currentSprint,
        sprint_start_at: period.start_at,
        sprint_duration_days: period.duration_days,
        sprint_day:
          sprint === state.currentSprint
            ? 5
            : sprint > state.currentSprint
              ? 0
              : period.duration_days,
      },
    });
  });
  await page.route('**/api/burndown/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const query = Object.fromEntries(url.searchParams);
    const body: unknown = request.postData() ? request.postDataJSON() : undefined;
    state.requests.push({ method, path, query, body });
    expect(request.headers().authorization).toBe(`Bearer ${catalog.access}`);
    const respond = (json: unknown, status = 200) => route.fulfill({ json, status });
    const denied = () => respond({ detail: 'Access denied' }, 403);

    if (state.expireNext) {
      state.expireNext = false;
      return respond({ detail: 'Expired token' }, 401);
    }

    if (path === '/api/burndown/boards/21/access/' && method === 'PATCH') {
      expect(query).toEqual({});
      if (!admin) return denied();
      const input = accessInput.parse(body);
      state.access.set(input.sprint_number, input.access_state);
      return respond({ board_id: 21, ...input });
    }

    const sprint = Number(query.sprint_number);
    expect(Number.isSafeInteger(sprint) && sprint > 0).toBe(true);
    const period = state.periods.get(sprint) ?? defaultPeriod;
    const access = state.access.get(sprint) ?? 'editable';
    const canEdit = admin || access === 'editable';
    if (!admin && access === 'disabled') return denied();
    const rows = state.entries.get(sprint) ?? [];

    if (path === '/api/burndown/boards/21/' && method === 'POST') {
      expect(query).toEqual({ sprint_number: String(sprint) });
      if (!canEdit) return denied();
      if (state.delayWrite) await state.delayWrite;
      if (state.failNextWrite) {
        state.failNextWrite = false;
        return respond({ description: ['Please try again.'] }, 400);
      }
      const payload = reportInput.parse(body);
      expect(
        payload.report_date >= period.start_date && payload.report_date <= period.end_date,
      ).toBe(true);
      const previous = rows.find(
        (row) => row.member_id === account && row.report_date === payload.report_date,
      );
      const original =
        previous ??
        burndownReport(id++, {
          member_id: account,
          member_name: members.find((member) => member.id === account)?.display_name ?? '',
        });
      const saved = {
        ...original,
        report_date: payload.report_date,
        estimated: payload.estimated === undefined ? original.estimated : payload.estimated,
        done: payload.done === undefined ? original.done : payload.done,
        description: payload.description ?? original.description,
      };
      const code = previous ? 200 : 201;
      state.entries.set(sprint, [...rows.filter((row) => row.id !== saved.id), saved]);
      state.writes.push({ status: code, body });
      if (state.failReadAfterWrite) state.readFailures.set(sprint, 503);
      return respond(saved, code);
    }

    if (
      method === 'GET' &&
      ['/api/burndown/boards/21/', '/api/burndown/boards/21/export.csv'].includes(path)
    ) {
      const { sprint_number: _, member_id, ...dates } = query;
      expect(_).toBe(String(sprint));
      const filters = burndownFilters.parse({
        ...dates,
        ...(member_id ? { member_id: Number(member_id) } : {}),
      });
      if (path.endsWith('export.csv')) {
        if (state.deniedExport) return denied();
        expect(request.headers().accept).toContain('text/csv');
        return route.fulfill({ body: csvBytes, contentType: 'text/csv; charset=utf-8' });
      }
      const failure = state.readFailures.get(sprint);
      if (failure) return respond({ detail: 'Unavailable' }, failure);
      if (state.delays.has(sprint)) await state.delays.get(sprint);
      const fixture: Burndown = {
        board_id: 21,
        can_edit: canEdit,
        access_state: access,
        today: state.serverToday,
        day_number: state.serverToday < period.start_date ? 0 : 5,
        sprint: {
          number: sprint,
          is_current: sprint === state.currentSprint,
          ...period,
        },
        summary: {
          total_cards: 8,
          completed_cards: 3,
          remaining_cards: 5,
          total_story_points: 21,
          completed_story_points: 8,
          remaining_story_points: 13,
          completed_cards_percentage: 37.5,
          completed_story_points_percentage: 38.1,
        },
        members,
        cards: [
          {
            id: 24,
            card_number: 4,
            title: 'Server snapshot card',
            story_point: 5,
            is_completed: false,
          },
        ],
        entries: rows.filter(
          (row) =>
            (filters.member_id === undefined || row.member_id === filters.member_id) &&
            (!filters.date_from || filters.date_from <= row.report_date) &&
            (!filters.date_to || filters.date_to >= row.report_date),
        ),
      };
      return respond(
        state.badResponse
          ? { ...fixture, sprint: { ...fixture.sprint, number: sprint + 1 } }
          : fixture,
      );
    }
    throw new Error(`Unexpected Burndown request: ${method} ${path}`);
  });
  return state;
}
