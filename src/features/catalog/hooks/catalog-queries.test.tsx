import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useWorkspaces, useCreateWorkspace, useCreateBoard } from './useCatalog';
import {
  clearSession,
  establishSession,
  getSession,
  privateKey,
} from '../../../shared/api/session';
import {
  workspaceList,
  workspaceDetail,
  boardDetail,
  status,
} from '../../../../tests/fixtures/catalog';
import { summarizeProgress } from './useWorkspaceMetrics';
import { ApiProvider } from '../../../app/providers/ApiProvider';
import { useQueryClient } from '@tanstack/react-query';
let client: QueryClient;
beforeEach(() => {
  establishSession('synthetic-access');
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
});
afterEach(() => {
  cleanup();
  client.clear();
  clearSession();
  vi.unstubAllGlobals();
});
function Wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
test('obsolete search is aborted and a slow previous response cannot replace the latest result', async () => {
  let finishOld: ((value: Response) => void) | undefined;
  let oldSignal: AbortSignal | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      if (url.includes('search=old')) {
        oldSignal = init?.signal ?? undefined;
        return new Promise<Response>((resolve) => {
          finishOld = resolve;
        });
      }
      return Promise.resolve(Response.json([{ ...workspaceList, name: 'New result' }]));
    }),
  );
  const hook = renderHook(({ search }) => useWorkspaces(search), {
    initialProps: { search: 'old' },
    wrapper: Wrapper,
  });
  await waitFor(() => expect(finishOld).toBeTypeOf('function'));
  hook.rerender({ search: 'new' });
  await waitFor(() => expect(hook.result.current.data?.[0]?.name).toBe('New result'));
  expect(oldSignal?.aborted).toBe(true);
  await act(async () => {
    finishOld?.(Response.json([{ ...workspaceList, name: 'Stale result' }]));
  });
  expect(hook.result.current.data?.[0]?.name).toBe('New result');
});
test('successful creations invalidate account lists, home counts, recents and workspace details', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      Response.json(url.includes('/create/') ? boardDetail : workspaceDetail, { status: 201 }),
    ),
  );
  const prefix = privateKey(getSession().revision);
  for (const suffix of [
    ['workspaces'],
    ['dashboard'],
    ['recents'],
    ['workspace', 10],
    ['workspace', 10, 'boards'],
  ])
    client.setQueryData([...prefix, ...suffix], { old: true });
  const hook = renderHook(() => ({ workspace: useCreateWorkspace(), board: useCreateBoard() }), {
    wrapper: Wrapper,
  });
  await act(async () => {
    await hook.result.current.workspace.mutateAsync({ name: 'Study' });
  });
  expect(client.getQueryState([...prefix, 'recents'])?.isInvalidated).toBe(true);
  await act(async () => {
    await hook.result.current.board.mutateAsync({ workspace_id: 10, name: 'Study' });
  });
  expect(client.getQueryState([...prefix, 'workspace', 10, 'boards'])?.isInvalidated).toBe(true);
});
test('workspace creation refreshes the directory even when its first read is pending', async () => {
  let finishOriginalRead: ((value: Response) => void) | undefined;
  const created = { ...workspaceDetail, id: 12, name: 'Research Lab' };
  let originalSignal: AbortSignal | null | undefined;
  let reads = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') return Response.json(created, { status: 201 });
      reads++;
      if (reads === 1) {
        originalSignal = init?.signal;
        return new Promise<Response>((resolve) => {
          finishOriginalRead = resolve;
        });
      }
      return Response.json([workspaceList, { ...created, board_count: 0 }]);
    }),
  );

  const hook = renderHook(() => ({ list: useWorkspaces(), create: useCreateWorkspace() }), {
    wrapper: Wrapper,
  });
  await waitFor(() => expect(reads).toBe(1));
  try {
    await act(async () => {
      await hook.result.current.create.mutateAsync({ name: created.name });
    });
    expect(originalSignal?.aborted).toBe(true);
  } finally {
    await act(async () => finishOriginalRead?.(Response.json([workspaceList])));
  }
  await waitFor(() =>
    expect(hook.result.current.list.data?.map((workspace) => workspace.id)).toEqual([10, 12]),
  );
});

test('denied mutations are not retried and do not invalidate a successful list', async () => {
  const fetch = vi.fn(async () =>
    Response.json({ detail: 'Workspace owner required' }, { status: 403 }),
  );
  vi.stubGlobal('fetch', fetch);
  const key = [...privateKey(getSession().revision), 'workspaces'];
  client.setQueryData(key, [workspaceList]);
  const hook = renderHook(useCreateBoard, { wrapper: Wrapper });
  await act(async () => {
    await expect(
      hook.result.current.mutateAsync({ workspace_id: 10, name: 'Study' }),
    ).rejects.toMatchObject({ status: 403 });
  });
  expect(fetch).toHaveBeenCalledOnce();
  expect(client.getQueryState(key)?.isInvalidated).toBe(false);
});
test('private cache is cleared immediately on logout and account changes', () => {
  const hook = renderHook(useQueryClient, { wrapper: ApiProvider });
  hook.result.current.setQueryData(['private', 1, 'contents'], { private: true });
  act(() => clearSession());
  expect(hook.result.current.getQueryCache().getAll()).toHaveLength(0);
  hook.result.current.setQueryData(['private', 2], { private: true });
  act(() => establishSession('next-account'));
  expect(hook.result.current.getQueryCache().getAll()).toHaveLength(0);
});
test('workspace completion is weighted by denominators, with no-card and partial data cases explicit', () => {
  const large = {
    ...status,
    board_progress: { total_cards: 90, completed_cards: 0, percentage: 0 },
  };
  expect(summarizeProgress([status, large], 2)).toEqual({
    total: 100,
    completed: 6,
    completion: 6,
  });
  expect(summarizeProgress([status, undefined], 2)).toBeNull();
  expect(summarizeProgress([status], 2)).toBeNull();
  expect(summarizeProgress([], 0)).toEqual({ total: 0, completed: 0, completion: null });
});
