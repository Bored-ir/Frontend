import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createQueryClient, bindPrivateCache } from '../../../shared/api/query-client';
import { clearSession, establishSession, getSessionSnapshot } from '../../../shared/api/session';
import { useSprintBoard } from './useSprintBoard';
import { boardCapabilities } from '../lib/board-capabilities';
import { useBoardMembers } from './useBoardQueries';
import {
  testBoard,
  testCard,
  testKanban,
  testList,
  testMembers,
  testStatus,
  testFilterOptions,
  testWorkspace,
  testTime,
  mockBoardListUpdate,
} from '../api/board-test-fixtures';

const clients: ReturnType<typeof createQueryClient>[] = [];
const cleanups: Array<() => void> = [];
beforeEach(() => establishSession('synthetic-access'));
afterEach(() => {
  cleanups.forEach((stop) => stop());
  clients.forEach((client) => client.clear());
  clearSession();
  vi.unstubAllGlobals();
});
function setup(manageable = true, positions = [1, 2]) {
  establishSession(
    `synthetic.${btoa(JSON.stringify({ user_id: manageable ? testBoard.owner : 700 }))}.access`,
  );
  const card = { ...structuredClone(testCard), board_id: 42, board_list_id: 6, checklist: null };
  let lists: (typeof testList)[] = positions.map((position, index) => ({
    ...testList,
    id: testList.id + index,
    position,
    cards: [],
  }));
  const withCards = (list: typeof testList) => ({
    ...list,
    cards: card.board_list_id === list.id ? [card] : [],
  });
  const writes: Array<{ path: string; body: Record<string, unknown> }> = [];
  let denied = false;
  let unavailable = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const path = new URL(url, 'https://test.invalid').pathname;
      if (init.method === 'PATCH') {
        const body: Record<string, unknown> = JSON.parse(String(init.body));
        writes.push({ path, body });
        if (denied) return Response.json({ detail: 'Permission changed' }, { status: 403 });
        if (path.includes('checklist-items'))
          return Response.json({
            id: 21,
            content: 'Step',
            position: 0,
            is_completed: body.is_completed,
            completed_by_user: 1,
            completed_at: testTime,
            created_at: testTime,
          });
        const listMatch = /^\/api\/boards\/42\/lists\/(\d+)\/$/.exec(path);
        if (listMatch) {
          const result = mockBoardListUpdate(lists, Number(listMatch[1]), body);
          if (result.status !== 200) return Response.json(result.json, { status: result.status });
          lists = result.lists;
          return Response.json(withCards(result.json));
        }
        Object.assign(card, body);
        if (body.is_completed !== undefined)
          card.completed_at = body.is_completed ? testTime : null;
        const assigneeIds = body.assignee_ids;
        if (Array.isArray(assigneeIds))
          card.assignees = testMembers
            .filter((member) => assigneeIds.includes(member.member_id))
            .map((member) => ({ id: member.member_id, display_name: member.display_name }));
        return Response.json(card);
      }
      if (path.endsWith('/lists/'))
        return unavailable
          ? Response.json({}, { status: 503 })
          : Response.json({
              ...testKanban,
              lists: lists.map(withCards),
            });
      if (path.endsWith('/members/')) return Response.json(testMembers);
      if (path.endsWith('/status/')) return Response.json(testStatus);
      if (path.endsWith('/filters/')) return Response.json(testFilterOptions);
      if (path.endsWith('/card-labels/')) return Response.json([]);
      if (path.includes('/workspaces/')) return Response.json(testWorkspace);
      return Response.json(testBoard);
    }),
  );
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  clients.push(client);
  cleanups.push(bindPrivateCache(client));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useSprintBoard(42, {}, { dashboardManageable: manageable }), {
    wrapper,
  });
  return {
    ...hook,
    client,
    wrapper,
    writes,
    card,
    deny: () => {
      denied = true;
    },
    failReads: () => {
      unavailable = true;
    },
  };
}

test.each([[], [1], [1, 2]].map((positions) => ({ positions })))(
  'same-index and invalid list moves do not write with positions $positions',
  async ({ positions }) => {
    const state = setup(true, positions);
    await waitFor(() => expect(state.result.current.controller).toBeDefined());
    const board = state.result.current.controller;
    await act(async () => {
      await board?.moveColumn('6', 0);
      await board?.moveColumn('6', 0.5);
      await board?.moveColumn('6', positions.length);
      await board?.moveColumn('missing', 0);
      await board?.reorderColumn('6', -1);
    });
    expect(state.writes).toEqual([]);
  },
);

test('keeps canonical order when the backend skips a move at the same stored position', async () => {
  const state = setup();
  await waitFor(() => expect(state.result.current.controller).toBeDefined());
  await act(async () => {
    await state.result.current.controller?.moveColumn('6', 1);
  });
  expect(state.writes).toEqual([{ path: '/api/boards/42/lists/6/', body: { position: 1 } }]);
  expect(state.result.current.controller?.columns.map(({ id, order }) => [id, order])).toEqual([
    ['6', 1],
    ['7', 2],
  ]);
});

test('controller completes and reopens explicitly, preserves canonical writes after failed refresh, and moves without changing completion', async () => {
  const state = setup();
  await waitFor(() => expect(state.result.current.capabilities.taskWrites).toBe(true));
  await waitFor(() => expect(state.result.current.controller).toBeDefined());
  await act(async () => {
    await state.result.current.controller?.completeTask?.('10001', true);
  });
  expect(state.writes.at(-1)?.body).toEqual({ is_completed: true });
  expect(state.result.current.controller?.data.tasks[0]).toMatchObject({
    columnId: '6',
    isCompleted: true,
    completedAt: testTime,
  });
  await act(async () => {
    await state.result.current.controller?.moveTask('10001', '7', 0);
  });
  expect(state.writes.at(-1)?.body).toEqual({ board_list_id: 7, position: 0 });
  expect(state.result.current.controller?.data.tasks[0]).toMatchObject({
    columnId: '7',
    isCompleted: true,
    completedAt: testTime,
  });
  await act(async () => {
    await state.result.current.controller?.renameColumn('7', 'Review');
  });
  expect(state.writes.at(-1)?.body).toEqual({ name: 'Review' });
  expect(state.result.current.controller?.data.tasks[0]).toMatchObject({
    isCompleted: true,
    completedAt: testTime,
  });
  state.failReads();
  await act(async () => {
    await state.result.current.controller?.completeTask?.('10001', false);
  });
  expect(state.result.current.controller?.data.tasks[0]).toMatchObject({
    columnId: '7',
    isCompleted: false,
    completedAt: null,
  });
  expect(state.result.current.showingPreviousResults).toBe(true);
});
test('denied completion preserves saved state and reports the failure without retry', async () => {
  const state = setup();
  await waitFor(() => expect(state.result.current.capabilities.taskWrites).toBe(true));
  await waitFor(() => expect(state.result.current.controller).toBeDefined());
  state.deny();
  await act(async () => {
    await expect(
      state.result.current.controller?.completeTask?.('10001', true),
    ).rejects.toMatchObject({ status: 403 });
  });
  expect(state.writes).toHaveLength(1);
  expect(state.result.current.mutationError).toMatchObject({ status: 403 });
  expect(state.result.current.controller?.data.tasks[0]?.isCompleted).toBe(false);
});
test('ordinary members can toggle items and comment, while all management and mixed item changes are denied', async () => {
  expect(boardCapabilities('api', false, true)).toMatchObject({
    taskWrites: false,
    checklistToggle: true,
    comments: true,
  });
  const state = setup(false);
  await waitFor(() => expect(state.result.current.controller).toBeDefined());
  const controller = state.result.current.controller;
  expect(state.result.current.capabilities).toMatchObject({
    taskWrites: false,
    taskCompletion: false,
    listWrites: false,
    checklistManagement: false,
    checklistToggle: true,
    comments: true,
    commentModeration: false,
  });
  await act(async () => {
    await expect(controller?.completeTask?.('10001', true)).rejects.toMatchObject({ status: 403 });
    await expect(controller?.moveTask('10001', '7', 0)).rejects.toMatchObject({ status: 403 });
    await expect(controller?.updateTask('10001', { assigneeIds: ['700'] })).rejects.toMatchObject({
      status: 403,
    });
    await expect(controller?.renameColumn('6', 'Renamed')).rejects.toMatchObject({ status: 403 });
    await expect(controller?.addColumn('New list')).rejects.toMatchObject({ status: 403 });
    await expect(controller?.deleteColumn('6')).rejects.toMatchObject({ status: 403 });
    await expect(
      controller?.editChecklist?.('10001', {
        type: 'update-item',
        id: 21,
        content: 'Disputed',
        is_completed: true,
      }),
    ).rejects.toMatchObject({ status: 403 });
    await controller?.editChecklist?.('10001', { type: 'update-item', id: 21, is_completed: true });
  });
  expect(state.writes).toEqual([
    { path: '/api/boards/checklist-items/21/', body: { is_completed: true } },
  ]);
});
test('loads roster and sends numeric user IDs on assignment changes while unrelated updates omit them', async () => {
  const state = setup();
  await waitFor(() => expect(state.result.current.members.data).toEqual(testMembers));
  await waitFor(() => expect(state.result.current.capabilities.taskWrites).toBe(true));
  await act(async () => {
    await state.result.current.controller?.updateTask('10001', {
      title: 'Changed',
    });
  });
  expect(state.writes.at(-1)?.body).toEqual({ title: 'Changed' });
  await act(async () => {
    await state.result.current.controller?.updateTask('10001', { assigneeIds: ['700', '701'] });
  });
  expect(state.writes.at(-1)?.body).toEqual({ assignee_ids: [700, 701] });
  expect(state.result.current.controller?.data.tasks[0]?.assigneeIds).toEqual(['700', '701']);
  await act(async () => {
    await state.result.current.controller?.updateTask('10001', { assigneeIds: [] });
  });
  expect(state.writes.at(-1)?.body).toEqual({ assignee_ids: [] });
  expect(state.result.current.controller?.data.tasks[0]?.assigneeIds).toEqual([]);
});
test('roster observers never reuse a previous board or account and ignore a late old roster', async () => {
  const state = setup();
  await waitFor(() => expect(state.result.current.members.isSuccess).toBe(true));
  let finish: (value: Response) => void = () => {};
  const late = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      url.includes('/43/') ? late : Promise.resolve(Response.json(testMembers)),
    ),
  );
  const observer = renderHook(({ id }) => useBoardMembers(id), {
    wrapper: state.wrapper,
    initialProps: { id: 42 },
  });
  await waitFor(() => expect(observer.result.current.data).toEqual(testMembers));
  observer.rerender({ id: 43 });
  expect(observer.result.current.data).toBeUndefined();
  const oldScope = getSessionSnapshot();
  act(() => establishSession('next-account'));
  expect(observer.result.current.data).toBeUndefined();
  observer.rerender({ id: 42 });
  await act(async () => {
    finish(Response.json([{ ...testMembers[0], display_name: 'Old private roster' }]));
  });
  await waitFor(() => expect(observer.result.current.data).toEqual(testMembers));
  expect(state.client.getQueryCache().findAll({ queryKey: ['boards', oldScope] })).toHaveLength(0);
});
