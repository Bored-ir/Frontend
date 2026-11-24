import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createQueryClient, bindPrivateCache } from '../../../shared/api/query-client';
import { clearSession, establishSession, getSessionSnapshot } from '../../../shared/api/session';
import { testCard } from '../../boards/api/board-test-fixtures';
import { taskKeys, useTaskDetails, useTaskOperations } from './useTaskApi';

const clients: ReturnType<typeof createQueryClient>[] = [];
const stops: Array<() => void> = [];
beforeEach(() => establishSession({ access: 'synthetic-access', refresh: '' }));
afterEach(() => {
  stops.forEach((stop) => stop());
  clients.forEach((client) => client.clear());
  clearSession();
  vi.unstubAllGlobals();
});
function setup() {
  const client = createQueryClient();
  clients.push(client);
  stops.push(bindPrivateCache(client));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}
const detail = { ...testCard, board_id: 42, board_list_id: 6, checklist: null };

test('task detail and comment caches are partitioned by board and cleared on account changes', async () => {
  let finish: (response: Response) => void = () => {};
  const late = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      url.includes('/20002/')
        ? late
        : Promise.resolve(Response.json(url.endsWith('/comments/') ? [] : detail)),
    ),
  );
  const { client, wrapper } = setup();
  const { result, rerender } = renderHook(({ boardId, id }) => useTaskDetails(boardId, id), {
    wrapper,
    initialProps: { boardId: 42, id: 10001 },
  });
  await waitFor(() => expect(result.current.detail.isSuccess).toBe(true));
  await waitFor(() => expect(result.current.comments.isSuccess).toBe(true));
  expect(taskKeys.detail('scope', 42, 10001)).not.toEqual(taskKeys.detail('scope', 43, 10001));
  rerender({ boardId: 43, id: 20002 });
  expect(result.current.detail.data).toBeUndefined();
  expect(result.current.comments.data).toBeUndefined();
  const oldScope = getSessionSnapshot();
  act(() => establishSession({ access: 'next-account', refresh: '' }));
  rerender({ boardId: 42, id: 10001 });
  await act(async () => {
    finish(Response.json({ ...detail, id: 20002, board_id: 43, title: 'Old account' }));
  });
  await waitFor(() => expect(result.current.detail.data?.title).toBe('Server task'));
  expect(client.getQueryCache().findAll({ queryKey: ['private', oldScope] })).toHaveLength(0);
});

test('a completion response from a previous account cannot repopulate details or reconcile the new board', async () => {
  let finish: (response: Response) => void = () => {};
  const late = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const fetch = vi.fn(() => late);
  vi.stubGlobal('fetch', fetch);
  const changed = vi.fn(async () => {});
  const { client, wrapper } = setup();
  const oldScope = getSessionSnapshot();
  client.setQueryData(taskKeys.detail(oldScope, 42, 10001), detail);
  const { result } = renderHook(() => useTaskOperations(42, changed), { wrapper });
  let pending: Promise<unknown> | undefined;
  act(() => {
    pending = result.current.mutateAsync({
      type: 'update',
      id: 10001,
      changes: { is_completed: true },
    });
  });
  await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
  act(() => establishSession({ access: 'next-account', refresh: '' }));
  await act(async () => {
    finish(Response.json({ ...detail, is_completed: true }));
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
  expect(changed).not.toHaveBeenCalled();
  expect(client.getQueryData(taskKeys.detail(oldScope, 42, 10001))).toBeUndefined();
});

test('confirmed cards cached before a detail observer mounts are removed on logout', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(detail)),
  );
  const { client, wrapper } = setup();
  const scope = getSessionSnapshot();
  const { result } = renderHook(() => useTaskOperations(42, async () => {}), { wrapper });
  await act(async () => {
    await result.current.mutateAsync({
      type: 'create',
      input: { title: 'New task', board_list_id: 6 },
    });
  });
  expect(client.getQueryData(taskKeys.detail(scope, 42, 10001))).toMatchObject({ id: 10001 });
  act(() => clearSession());
  expect(client.getQueryData(taskKeys.detail(scope, 42, 10001))).toBeUndefined();
});
