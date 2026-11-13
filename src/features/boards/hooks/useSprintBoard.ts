import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useApiSession } from '../../../shared/api/session';
import { ApiError } from '../../../shared/api/http';
import { mapBoard } from '../api/board-adapters';
import type { KanbanDto } from '../api/board-schemas';
import type { BoardFilters } from '../api/board-api';
import {
  useBoard,
  useBoardWorkspace,
  boardKeys,
  useBoardLists,
  useBoardStatus,
  useBoardFilterOptions,
  useListMutations,
} from './useBoardQueries';
import type { SprintBoardController } from '../types/board-types';

const unsupported = () => {
  throw new Error('This task operation is unavailable until the backend provides an endpoint.');
};
export function useSprintBoard(boardId: number, filters: BoardFilters) {
  const session = useApiSession();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState(filters.search ?? '');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(filters.search ?? ''), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);
  const metadata = useBoard(boardId);
  const workspace = useBoardWorkspace(metadata.data?.workspace_id ?? 0, Boolean(metadata.data));
  const lists = useBoardLists(boardId, { ...filters, search });
  const status = useBoardStatus(boardId);
  const options = useBoardFilterOptions(boardId);
  const mutations = useListMutations(boardId);
  const [mutationError, setMutationError] = useState<unknown>(null);
  // A failed new filter may still have a prior successful result in Query's cache. Keep the
  // view/drafts mounted and identify those rows as previous results instead of faking success.
  const lastSuccessful = lists.isError
    ? queryClient
        .getQueryCache()
        .findAll({ queryKey: [...boardKeys.detail(session.scope, boardId), 'lists'] })
        .filter((query) => query.state.status === 'success')
        .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)[0]
    : undefined;
  const previousLists = lastSuccessful
    ? queryClient.getQueryData<KanbanDto>(lastSuccessful.queryKey)
    : undefined;
  const displayLists = lists.data ?? previousLists;
  const data =
    metadata.data && displayLists
      ? mapBoard(metadata.data, displayLists, workspace.data)
      : undefined;
  const columns = data?.columns ?? [];
  async function write<T>(operation: () => Promise<T>): Promise<T> {
    if (session.authenticationRequired) throw new ApiError('Authentication required.', 401);
    setMutationError(null);
    try {
      return await operation();
    } catch (error) {
      setMutationError(error);
      throw error;
    }
  }
  async function moveColumn(id: string, index: number) {
    const currentIndex = columns.findIndex((c) => c.id === id);
    const column = columns[currentIndex];
    const target = columns[index];
    if (!column || !target || currentIndex === index) return;
    // Only the moved list is patched. Server response/refetch decides all canonical positions.
    await write(() =>
      mutations.update.mutateAsync({ listId: Number(id), changes: { position: target.order } }),
    );
  }
  const controller: SprintBoardController | undefined = data
    ? {
        data,
        columns,
        addColumn: async (name) =>
          String(
            (await write(() => mutations.create.mutateAsync({ name, list_type: 'custom' }))).id,
          ),
        renameColumn: async (id, name) => {
          await write(() =>
            mutations.update.mutateAsync({ listId: Number(id), changes: { name } }),
          );
        },
        deleteColumn: async (id) => {
          await write(() => mutations.remove.mutateAsync(Number(id)));
        },
        moveColumn,
        reorderColumn: (id, direction) =>
          moveColumn(id, columns.findIndex((c) => c.id === id) + direction),
        createTask: unsupported,
        updateTask: unsupported,
        moveTask: unsupported,
        addComment: unsupported,
      }
    : undefined;
  return {
    controller,
    workspace,
    status,
    options,
    mutationError,
    pending: mutations.pending,
    loading: metadata.isPending || lists.isPending,
    showingPreviousResults: Boolean(lists.error && displayLists),
    fetching: metadata.isFetching || lists.isFetching || search !== (filters.search ?? ''),
    error: metadata.error ?? lists.error,
    authenticationRequired: session.authenticationRequired,
    retry: () => {
      void metadata.refetch();
      void lists.refetch();
    },
  };
}
