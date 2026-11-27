import { afterEach, expect, test, vi } from 'vitest';
import {
  catalogApi,
  ContractError,
  mapBoard,
  mapDashboardBoard,
  mapSidebarBoard,
} from './catalog-api';
import {
  boardCreateSchema,
  sidebarBoardSchema,
  statusSchema,
  workspaceCreateSchema,
} from './catalog-schemas';
import { establishSession, clearSession } from '../../../shared/api/session';
import {
  boardDetail,
  dashboard,
  dashboardBoard,
  sidebarBoard,
  status,
  workspaceDetail,
} from '../../../../tests/fixtures/catalog';

afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
});
function mockResponse(value: unknown, status = 200) {
  establishSession({ access: 'synthetic-access', refresh: 'synthetic-refresh' });
  return vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(value, { status })),
  );
}
test('maps the three distinct board contracts without deriving a workspace ID from a name', () => {
  expect(mapDashboardBoard(dashboardBoard)).not.toHaveProperty('workspaceId');
  expect(mapSidebarBoard(sidebarBoardSchema.parse(sidebarBoard)).workspaceId).toBe(10);
  expect(mapBoard(boardDetail).workspaceId).toBe(10);
  expect(mapSidebarBoard(sidebarBoardSchema.parse(sidebarBoard))).not.toHaveProperty('starred');
});
test('create schemas trim names, apply defaults and strip unsupported write fields', () => {
  expect(workspaceCreateSchema.parse({ name: '  Research  ', owner: 6, icon_id: 20 })).toEqual({
    name: 'Research',
    icon_id: 20,
  });
  expect(
    boardCreateSchema.parse({
      workspace_id: 10,
      name: '  Board ',
      favorite_by: [1],
      owner: 1,
      current_sprint_number: 9,
      is_archived: true,
      background_color: 'red',
    }),
  ).toEqual({ workspace_id: 10, name: 'Board', icon_id: 1, sprint_duration_days: 14 });
  for (const icon_id of [17, 18, 19, 20])
    expect(workspaceCreateSchema.safeParse({ name: 'X', icon_id }).success).toBe(true);
});
test('rejects invalid create values before sending any request', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  for (const input of [{ name: ' ' }, { name: 'x'.repeat(151) }, { name: 'X', icon_id: 21 }])
    expect(workspaceCreateSchema.safeParse(input).success).toBe(false);
  for (const values of [
    { name: '' },
    { name: 'x'.repeat(256) },
    { category: 'x'.repeat(101) },
    { sprint_duration_days: 0 },
    { sprint_duration_days: 366 },
    { sprint_duration_days: 1.5 },
    { workspace_id: -1 },
  ])
    expect(boardCreateSchema.safeParse({ workspace_id: 10, name: 'X', ...values }).success).toBe(
      false,
    );
  await expect(catalogApi.createBoard({ workspace_id: 10, name: ' ' })).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
test('posts only documented creation fields and uses the backend entity IDs', async () => {
  mockResponse(workspaceDetail, 201);
  expect(
    (await catalogApi.createWorkspace({ name: ' University Projects ', icon_id: 19 })).id,
  ).toBe(10);
  const fetch = vi.mocked(globalThis.fetch);
  expect(fetch.mock.calls[0]?.[0]).toBe('/api/boards/workspaces/');
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
    name: 'University Projects',
    icon_id: 19,
  });
  fetch.mockResolvedValueOnce(Response.json(boardDetail, { status: 201 }));
  await catalogApi.createBoard({ name: 'Study', workspace_id: 10 });
  expect(JSON.parse(String(fetch.mock.calls[1]?.[1]?.body))).toEqual({
    name: 'Study',
    workspace_id: 10,
    icon_id: 1,
    sprint_duration_days: 14,
  });
});
test('dashboard uses shared-membership endpoint and documented filters only', async () => {
  mockResponse(dashboard);
  const result = await catalogApi.dashboard('systems', 'all');
  expect(globalThis.fetch).toHaveBeenCalledWith(
    '/api/boards/dashboard/?search=systems&access=all',
    expect.anything(),
  );
  expect(result.groups[0]?.boards[0]).not.toHaveProperty('workspaceId');
});
test('malformed and mismatched board statistics cannot become zero or leak another board', async () => {
  expect(
    statusSchema.safeParse({
      ...status,
      board_progress: { ...status.board_progress, completed_cards: 12 },
    }).success,
  ).toBe(false);
  expect(statusSchema.safeParse({ ...status, board_progress: null }).success).toBe(false);
  mockResponse(status);
  await expect(catalogApi.status(99, new AbortController().signal)).rejects.toBeInstanceOf(
    ContractError,
  );
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({}));
  await expect(catalogApi.dashboard()).rejects.toBeInstanceOf(ContractError);
});
test('optional sidebar fields remain unknown and archived boards remain explicit', () => {
  const dto = sidebarBoardSchema.parse({
    id: 1,
    name: 'Archived',
    owner: 1,
    workspace: 10,
    created_at: boardDetail.created_at,
    updated_at: boardDetail.updated_at,
    is_archived: true,
  });
  expect(mapSidebarBoard(dto).isArchived).toBe(true);
  expect(mapSidebarBoard(dto).description).toBeUndefined();
});

test('reads a validated activity page and keeps the existing workspace preview contract', async () => {
  const signal = new AbortController().signal;
  const event = {
    id: 101,
    board_id: 21,
    actor_id: 5,
    actor_display_name: null,
    action: 'updated',
    created_at: boardDetail.created_at,
  };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ count: 120, limit: 50, offset: 50, results: [event] }))
    .mockResolvedValueOnce(Response.json({ count: 120, limit: 5, offset: 0, results: [event] }))
    .mockResolvedValueOnce(
      Response.json({ count: 1, limit: 50, offset: 0, results: [{ ...event, board_id: 22 }] }),
    );
  establishSession({ access: 'synthetic-access', refresh: 'synthetic-refresh' });
  vi.stubGlobal('fetch', fetch);

  await expect(catalogApi.activityPage(21, { limit: 50, offset: 50 }, signal)).resolves.toEqual({
    count: 120,
    limit: 50,
    offset: 50,
    results: [event],
  });
  await expect(catalogApi.activities(21, signal)).resolves.toEqual([event]);
  await expect(
    catalogApi.activityPage(21, { limit: 50, offset: 0 }, signal),
  ).rejects.toBeInstanceOf(ContractError);
  expect(
    fetch.mock.calls.map(([url]) => new URL(String(url), window.location.origin).pathname),
  ).toEqual(Array(3).fill('/api/boards/21/activities/'));
  expect(
    fetch.mock.calls.map(([url]) => new URL(String(url), window.location.origin).search),
  ).toEqual(['?limit=50&offset=50', '?limit=5&offset=0', '?limit=50&offset=0']);
  expect(fetch.mock.calls[0]?.[1]).toMatchObject({ signal });
});
