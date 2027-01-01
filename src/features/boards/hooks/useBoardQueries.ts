import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { monitoringMeta } from '../../../shared/monitoring/report';
import {
  getSessionSnapshot,
  isAuthenticationRequired,
  privateKey,
  useApiSession,
  useSession,
} from '../../../shared/api/session';
import { boardApi, type BoardFilters } from '../api/board-api';
import type { CreateListDto, UpdateListDto, KanbanDto, BoardListDto } from '../api/board-schemas';

export const boardKeys = {
  all: (scope: string) => ['boards', scope] as const,
  detail: (scope: string, id: number) => ['boards', scope, id] as const,
  lists: (scope: string, id: number, filters: BoardFilters) =>
    ['boards', scope, id, 'lists', filters] as const,
};
export function useBoards(enabled = true) {
  const session = useApiSession();
  return useQuery({
    queryKey: boardKeys.all(session.scope),
    queryFn: ({ signal }) => boardApi.list(signal),
    enabled: enabled && !session.authenticationRequired,
    meta: { private: true },
  });
}
export function useBoardWorkspace(id: number, enabled: boolean) {
  const session = useApiSession();
  return useQuery({
    queryKey: ['workspaces', session.scope, id],
    queryFn: ({ signal }) => boardApi.workspace(id, signal),
    enabled: enabled && Number.isSafeInteger(id) && id > 0 && !session.authenticationRequired,
    meta: { private: true },
  });
}
function useBoardQuery<T>(
  id: number,
  part: string,
  load: (id: number, signal: AbortSignal) => Promise<T>,
  enabled: boolean,
) {
  const session = useApiSession();
  return useQuery({
    queryKey: [...boardKeys.detail(session.scope, id), part],
    queryFn: ({ signal }) => load(id, signal),
    enabled: enabled && Number.isSafeInteger(id) && id > 0 && !session.authenticationRequired,
    meta: { private: true, ...monitoringMeta('board.load') },
  });
}
export function useBoard(id: number, enabled = true) {
  const query = useBoardQuery(id, 'metadata', boardApi.detail, enabled);
  const client = useQueryClient();
  const { revision } = useSession();
  useEffect(() => {
    if (query.dataUpdatedAt)
      void client.invalidateQueries({ queryKey: [...privateKey(revision), 'recents'] });
  }, [client, revision, query.dataUpdatedAt]);
  return query;
}
export const useBoardMembers = (id: number, enabled = true) =>
  useBoardQuery(id, 'members', boardApi.members, enabled);
export function boardStatusOptions(scope: string, id: number, sprintNumber?: number) {
  return queryOptions({
    queryKey: [...boardKeys.detail(scope, id), 'status', sprintNumber],
    queryFn: ({ signal }) => boardApi.status(id, signal, sprintNumber),
    meta: { private: true },
  });
}
export function useBoardStatus(id: number, sprintNumber?: number, enabled = true) {
  const session = useApiSession();
  return useQuery({
    ...boardStatusOptions(session.scope, id, sprintNumber),
    enabled: enabled && Number.isSafeInteger(id) && id > 0 && !session.authenticationRequired,
  });
}
export const useBoardFilterOptions = (id: number, enabled = true) =>
  useBoardQuery(id, 'filters', boardApi.filters, enabled);
export const useBoardAssignedCards = (id: number, enabled: boolean) =>
  useBoardQuery(id, 'assigned-cards', boardApi.assignedCardIds, enabled);
export const useBoardCards = (id: number, enabled = true) =>
  useBoardQuery(id, 'cards', boardApi.listCards, enabled);
export function useBoardLists(id: number, filters: BoardFilters, enabled = true) {
  const session = useApiSession();
  return useQuery({
    queryKey: boardKeys.lists(session.scope, id, filters),
    queryFn: ({ signal }) => boardApi.lists(id, filters, signal),
    placeholderData: (previous, query) =>
      query?.queryKey[1] === session.scope && query.queryKey[2] === id ? previous : undefined,
    enabled: enabled && id > 0 && !session.authenticationRequired,
    meta: { private: true },
  });
}

export function useListMutations(boardId: number) {
  const client = useQueryClient();
  const { scope } = useApiSession();
  const currentSession = () => scope === getSessionSnapshot() && !isAuthenticationRequired();
  const listKey = [...boardKeys.detail(scope, boardId), 'lists'];
  function reconcileList(list: BoardListDto) {
    if (!currentSession()) return;
    client.setQueriesData<KanbanDto>({ queryKey: listKey }, (previous) => {
      if (!previous) return previous;
      const exists = previous.lists.some((entry) => entry.id === list.id);
      // Keep each filtered query's card subset until its canonical refetch completes.
      return {
        ...previous,
        lists: exists
          ? previous.lists.map((entry) =>
              entry.id === list.id ? { ...list, cards: entry.cards } : entry,
            )
          : [...previous.lists, list],
      };
    });
  }
  const reconcile = async () => {
    if (scope !== getSessionSnapshot() || isAuthenticationRequired()) return;
    await client.invalidateQueries({ queryKey: boardKeys.detail(scope, boardId) });
  };
  const create = useMutation({
    mutationFn: (input: CreateListDto) => boardApi.createList(boardId, input),
    onSuccess: async (list) => {
      reconcileList(list);
      await reconcile();
    },
  });
  const update = useMutation({
    mutationFn: ({ listId, changes }: { listId: number; changes: UpdateListDto }) =>
      boardApi.updateList(boardId, listId, changes),
    onSuccess: async (list, { changes }) => {
      // A move can renumber every list. Only the board query returns their full order.
      if (changes.position === undefined) reconcileList(list);
      await reconcile();
    },
  });
  const remove = useMutation({
    mutationFn: (listId: number) => boardApi.deleteList(boardId, listId),
    onSuccess: async (_result, listId) => {
      if (currentSession())
        client.setQueriesData<KanbanDto>({ queryKey: listKey }, (previous) =>
          previous
            ? { ...previous, lists: previous.lists.filter((list) => list.id !== listId) }
            : previous,
        );
      await reconcile();
    },
  });
  return {
    create,
    update,
    remove,
    pending: create.isPending || update.isPending || remove.isPending,
  };
}
