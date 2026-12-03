import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createQueryClient, bindPrivateCache } from '../../../shared/api/query-client';
import { clearSession, establishSession } from '../../../shared/api/session';
import { useBoardLists, useBoard, useListMutations, boardKeys } from './useBoardQueries';
import { testBoard, testKanban, testList } from '../api/board-test-fixtures';

const clients: ReturnType<typeof createQueryClient>[] = [];
const cleanups: Array<() => void> = [];
afterEach(() => {
  cleanups.forEach((stop) => stop());
  clients.forEach((client) => client.clear());
  vi.unstubAllGlobals();
  clearSession();
});
beforeEach(() => establishSession({ access: 'synthetic-access', refresh: '' }));
function setup() {
  const client = createQueryClient();
  clients.push(client);
  cleanups.push(bindPrivateCache(client));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}
test('shows loading/success, isolates boards and filters, and invalidates only the changed board', async () => {
  const requests: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      requests.push(`${init.method} ${url}`);
      return Response.json(
        init.method === 'POST'
          ? { ...testList, id: 8, cards: [] }
          : url.endsWith('/lists/')
            ? testKanban
            : testBoard,
      );
    }),
  );
  const { client, wrapper } = setup();
  const { result } = renderHook(
    () => ({ lists: useBoardLists(42, {}), mutation: useListMutations(42) }),
    { wrapper },
  );
  expect(result.current.lists.isPending).toBe(true);
  await waitFor(() => expect(result.current.lists.isSuccess).toBe(true));
  client.setQueryData(boardKeys.detail('other', 99), { name: 'Other board' });
  await act(async () => {
    await result.current.mutation.create.mutateAsync({ name: 'New list' });
  });
  expect(requests.filter((r) => r === 'GET /api/boards/42/lists/')).toHaveLength(2);
  expect(client.getQueryData(boardKeys.detail('other', 99))).toEqual({ name: 'Other board' });
  expect(boardKeys.lists('scope', 42, { priority: 'high' })).not.toEqual(
    boardKeys.lists('scope', 42, { priority: 'low' }),
  );
  expect(boardKeys.lists('scope', 42, {})).not.toEqual(boardKeys.lists('scope', 43, {}));
});
test('401 clears protected cache and gates queries without retries; 403 retains other data', async () => {
  const request = vi.fn(async () => Response.json({ detail: 'Denied' }, { status: 401 }));
  vi.stubGlobal('fetch', request);
  const { client, wrapper } = setup();
  client.setQueryData(['public'], { name: 'Public' });
  client.setQueryDefaults(['private'], { meta: { private: true } });
  client.setQueryData(['private'], { name: 'Secret' });
  const { result } = renderHook(() => useBoard(42), { wrapper });
  await waitFor(() => expect(result.current.fetchStatus).toBe('idle'));
  const urls = request.mock.calls.map((call) => String(call.at(0) ?? ''));
  // One protected board GET, then one refresh attempt — Query must not retry the board.
  expect(urls.filter((url) => url.includes('/api/boards/42/'))).toHaveLength(1);
  expect(urls.some((url) => url.includes('/api/accounts/refresh/'))).toBe(true);
  expect(client.getQueryData(['private'])).toBeUndefined();
  expect(client.getQueryData(['public'])).toBeDefined();
  request.mockImplementation(async () => Response.json({ detail: 'Denied' }, { status: 403 }));
  act(() => establishSession({ access: 'synthetic-access', refresh: '' }));
  await waitFor(() => expect(result.current.error).toMatchObject({ status: 403 }));
  expect(client.getQueryData(['public'])).toBeDefined();
});
test('forwards cancellation and avoids automatic mutation retry or false optimistic success', async () => {
  let signal: AbortSignal | null | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn((_url, init: RequestInit) => {
      signal = init.signal;
      return new Promise((_resolve, reject) =>
        signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))),
      );
    }),
  );
  const { wrapper } = setup();
  const pending = renderHook(() => useBoardLists(42, { search: 'old' }), { wrapper });
  await waitFor(() => expect(signal).toBeDefined());
  pending.unmount();
  expect(signal?.aborted).toBe(true);
  const request = vi.fn(async () => Response.json({ detail: 'Conflict' }, { status: 409 }));
  vi.stubGlobal('fetch', request);
  const { result } = renderHook(() => useListMutations(42), { wrapper });
  await act(async () => {
    await expect(
      result.current.update.mutateAsync({ listId: 6, changes: { name: 'Draft' } }),
    ).rejects.toMatchObject({ status: 409 });
  });
  expect(request).toHaveBeenCalledOnce();
  await waitFor(() => expect(result.current.update.isError).toBe(true));
});

function deferredResponse() {
  let complete: (response: Response) => void = () => {};
  const promise = new Promise<Response>((resolve) => {
    complete = resolve;
  });
  return { promise, complete };
}

test('a delayed old search cannot replace newer results, even if the transport finishes after abort', async () => {
  const old = deferredResponse();
  let oldSignal: AbortSignal | null | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      if (url.includes('search=old')) {
        oldSignal = init.signal;
        return old.promise;
      }
      return Promise.resolve(
        Response.json({ ...testKanban, lists: [{ ...testList, name: 'Newest' }] }),
      );
    }),
  );
  const { wrapper } = setup();
  const { result, rerender } = renderHook(({ search }) => useBoardLists(42, { search }), {
    wrapper,
    initialProps: { search: 'old' },
  });
  await waitFor(() => expect(oldSignal).toBeDefined());
  rerender({ search: 'new' });
  await waitFor(() => expect(result.current.data?.lists[0]?.name).toBe('Newest'));
  expect(oldSignal?.aborted).toBe(true);
  await act(async () =>
    old.complete(Response.json({ ...testKanban, lists: [{ ...testList, name: 'Obsolete' }] })),
  );
  expect(result.current.data?.lists[0]?.name).toBe('Newest');
});

test('board and account switches expose no previous rows and ignore late private responses', async () => {
  const late = deferredResponse();
  const request = vi.fn((url: string) => {
    if (url.includes('/43/')) return late.promise;
    return Promise.resolve(Response.json(testKanban));
  });
  vi.stubGlobal('fetch', request);
  const { client, wrapper } = setup();
  const { result, rerender } = renderHook(({ id }) => useBoardLists(id, {}), {
    wrapper,
    initialProps: { id: 42 },
  });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  rerender({ id: 43 });
  expect(result.current.data).toBeUndefined();
  await waitFor(() => expect(request.mock.calls.some(([url]) => url.includes('/43/'))).toBe(true));
  act(() => establishSession({ access: 'synthetic-access', refresh: '' }));
  expect(result.current.data).toBeUndefined();
  expect(
    client
      .getQueryCache()
      .findAll({ queryKey: ['boards'] })
      .every((q) => q.state.data === undefined),
  ).toBe(true);
  rerender({ id: 42 });
  await waitFor(() => expect(result.current.data?.board.id).toBe(42));
  await act(async () =>
    late.complete(Response.json({ ...testKanban, board: { ...testKanban.board, id: 43 } })),
  );
  expect(result.current.data?.board.id).toBe(42);
});

test('a mutation completed after an account switch cannot repopulate private caches', async () => {
  const late = deferredResponse();
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, init: RequestInit) =>
      init.method === 'POST' ? late.promise : Promise.resolve(Response.json(testKanban)),
    ),
  );
  const { client, wrapper } = setup();
  const { result } = renderHook(
    () => ({ lists: useBoardLists(42, {}), mutation: useListMutations(42) }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.lists.isSuccess).toBe(true));
  let mutation: Promise<unknown> | undefined;
  act(() => {
    mutation = result.current.mutation.create.mutateAsync({ name: 'Old account draft' });
  });
  await waitFor(() => expect(result.current.mutation.create.isPending).toBe(true));
  const oldKeys = client
    .getQueryCache()
    .getAll()
    .map((q) => q.queryKey);
  act(() => establishSession({ access: 'synthetic-access', refresh: '' }));
  await act(async () => {
    late.complete(Response.json({ ...testList, id: 8, name: 'Old account list' }));
    await expect(mutation).rejects.toMatchObject({ name: 'AbortError' });
  });
  expect(oldKeys.every((key) => client.getQueryData(key) === undefined)).toBe(true);
  await waitFor(() => expect(result.current.lists.isSuccess).toBe(true));
  expect(result.current.lists.data?.lists.some((list) => list.id === 8)).toBe(false);
});

test('canonical refetch order wins over requested and returned list positions', async () => {
  let updated = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      if (init.method === 'PATCH') {
        updated = true;
        return Response.json({ ...testList, position: 9 });
      }
      return Response.json({
        ...testKanban,
        lists: updated
          ? [
              { ...testList, position: 4 },
              { ...testList, id: 7, position: 1 },
            ]
          : [testList],
      });
    }),
  );
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({ lists: useBoardLists(42, {}), mutation: useListMutations(42) }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.lists.isSuccess).toBe(true));
  await act(async () => {
    await result.current.mutation.update.mutateAsync({ listId: 6, changes: { position: 2 } });
  });
  await waitFor(() =>
    expect(result.current.lists.data?.lists.map((list) => [list.id, list.position])).toEqual([
      [6, 4],
      [7, 1],
    ]),
  );
});

test('a successful write followed by a failed refetch retains confirmed fields and filtered card subsets', async () => {
  let saved = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      if (init.method === 'PATCH') {
        saved = true;
        return Response.json({ ...testList, name: 'Saved name', cards: [] });
      }
      return saved
        ? Response.json({ detail: 'Unavailable' }, { status: 503 })
        : Response.json(testKanban);
    }),
  );
  const { client, wrapper } = setup();
  client.setDefaultOptions({ queries: { retry: false } });
  const { result } = renderHook(
    () => ({ lists: useBoardLists(42, {}), mutation: useListMutations(42) }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.lists.isSuccess).toBe(true));
  const cards = result.current.lists.data?.lists[0]?.cards;
  await act(async () => {
    await result.current.mutation.update.mutateAsync({
      listId: 6,
      changes: { name: 'Saved name' },
    });
  });
  await waitFor(() => expect(result.current.lists.isError).toBe(true));
  expect(result.current.mutation.update.isSuccess).toBe(true);
  expect(result.current.lists.data?.lists[0]).toMatchObject({ name: 'Saved name', cards });
});
