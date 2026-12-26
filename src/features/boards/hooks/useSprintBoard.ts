import { useSession, getSessionSnapshot, privateKey } from '../../../shared/api/session';
import { useTaskOperations, useTaskLabels, taskChangesDto, type TaskChange } from '../../tasks/api';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useApiSession } from '../../../shared/api/session';
import { ApiError } from '../../../shared/api/http';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue';
import { boardCapabilities, isBoardAdmin } from '../lib/board-capabilities';
import { mapBoard, withMemberAvatarColors } from '../api/board-adapters';
import type { KanbanDto } from '../api/board-schemas';
import type { BoardFilters } from '../api/board-api';
import {
  useBoard,
  useBoardAssignedCards,
  useBoardMembers,
  useBoardWorkspace,
  boardKeys,
  useBoardLists,
  useBoardStatus,
  useBoardFilterOptions,
  useListMutations,
} from './useBoardQueries';
import type { SprintBoardController } from '../types/board-types';

export function useSprintBoard(
  boardId: number,
  { use_embedding, ...filters }: BoardFilters,
  {
    sprintNumber,
    dashboardManageable,
    myWork = false,
  }: { sprintNumber?: number | undefined; dashboardManageable?: boolean; myWork?: boolean } = {},
) {
  const session = useApiSession();
  const identity = useSession();
  const labels = useTaskLabels(boardId);
  const busy = useRef(false);
  const queryClient = useQueryClient();
  const query = filters.search?.trim() ?? '';
  const debouncedSearch = useDebouncedValue(query);
  const search = query ? debouncedSearch : '';
  const useEmbedding = Boolean(search && use_embedding);
  const metadata = useBoard(boardId);
  const workspace = useBoardWorkspace(metadata.data?.workspace_id ?? 0, Boolean(metadata.data));
  const lists = useBoardLists(boardId, {
    ...filters,
    search,
    ...(useEmbedding ? { use_embedding: true } : {}),
  });
  const assignedCards = useBoardAssignedCards(boardId, myWork);
  const status = useBoardStatus(boardId, sprintNumber);
  const members = useBoardMembers(boardId);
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
      ? withMemberAvatarColors(
          mapBoard(metadata.data, displayLists, workspace.data),
          members.isSuccess ? members.data : undefined,
        )
      : undefined;
  const assignedCardIds = myWork
    ? new Set(assignedCards.isSuccess ? assignedCards.data : [])
    : null;
  const columns = data?.columns ?? [];
  const manageable =
    !data?.isArchived &&
    (metadata.data?.owner === Number(identity.accountId) || dashboardManageable === true);
  const capabilities = {
    ...boardCapabilities('api', manageable, data?.isArchived),
    listWrites:
      !data?.isArchived &&
      isBoardAdmin(
        identity.accountId === null ? null : Number(identity.accountId),
        metadata.data?.owner,
        members.isSuccess ? members.data : undefined,
      ),
  };
  const taskMutations = useTaskOperations(boardId, async (change: TaskChange) => {
    if (session.scope !== getSessionSnapshot()) return;
    if (change.type === 'saved')
      queryClient.setQueriesData<KanbanDto>(
        { queryKey: [...boardKeys.detail(session.scope, boardId), 'lists'] },
        (previous) => {
          if (!previous) return previous;
          const card = change.card;
          if (card.is_archived) {
            return {
              ...previous,
              lists: previous.lists.map((list) => ({
                ...list,
                cards: list.cards.filter((entry) => Number(entry.id) !== Number(card.id)),
              })),
            };
          }
          const existing = previous.lists
            .flatMap((list) => list.cards)
            .find((entry) => entry.id === card.id);
          if (!existing) return previous;
          const updated = {
            ...existing,
            title: card.title,
            description:
              card.description === undefined ? existing.description : (card.description ?? ''),
            priority: card.priority ?? existing.priority,
            assignees: card.assignees,
            labels: card.labels,
            story_point: card.story_point === undefined ? existing.story_point : card.story_point,
            due_date: card.due_date === undefined ? existing.due_date : card.due_date,
            completed_at:
              card.completed_at === undefined ? existing.completed_at : card.completed_at,
            sprint_number:
              card.sprint_number === undefined ? existing.sprint_number : card.sprint_number,
            is_completed: card.is_completed ?? existing.is_completed,
            position: card.position ?? existing.position,
            updated_at: card.updated_at ?? existing.updated_at,
          };
          return {
            ...previous,
            lists: previous.lists.map((list) => ({
              ...list,
              cards: [
                ...list.cards.filter((entry) => entry.id !== card.id),
                ...(list.id === card.board_list_id ? [updated] : []),
              ],
            })),
          };
        },
      );
    if (change.type === 'deleted')
      queryClient.setQueriesData<KanbanDto>(
        { queryKey: [...boardKeys.detail(session.scope, boardId), 'lists'] },
        (previous) =>
          previous
            ? {
                ...previous,
                lists: previous.lists.map((list) => ({
                  ...list,
                  // Coerce IDs — kanban DTOs are numeric, but callers may pass string task ids.
                  cards: list.cards.filter((card) => Number(card.id) !== Number(change.id)),
                })),
              }
            : previous,
      );
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: boardKeys.detail(session.scope, boardId) }),
      queryClient.invalidateQueries({ queryKey: privateKey(identity.revision) }),
    ]);
  });
  async function taskWrite(
    operation: Parameters<typeof taskMutations.mutateAsync>[0],
    allowed = capabilities.taskWrites,
  ) {
    if (!allowed) throw new ApiError('You cannot perform this action on this board.', 403);
    if (busy.current) throw new Error('Wait for the current save to finish.');
    busy.current = true;
    try {
      await write(() => taskMutations.mutateAsync(operation));
    } finally {
      busy.current = false;
    }
  }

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

  async function writeList<T>(operation: () => Promise<T>): Promise<T> {
    if (!capabilities.listWrites) throw new ApiError('You cannot manage this board.', 403);
    try {
      return await write(operation);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 403 &&
        session.scope === getSessionSnapshot()
      )
        void members.refetch();
      throw error;
    }
  }
  async function moveColumn(id: string, index: number) {
    if (!capabilities.listWrites) throw new ApiError('You cannot manage this board.', 403);
    const currentIndex = columns.findIndex((c) => c.id === id);
    const column = columns[currentIndex];
    if (!column || !columns[index] || currentIndex === index) return;
    // The API inserts at the destination index in the ordered active lists.
    await write(() =>
      mutations.update.mutateAsync({ listId: column.backendId, changes: { position: index } }),
    );
  }
  const controller: SprintBoardController | undefined = data
    ? {
        data:
          sprintNumber === undefined && !assignedCardIds
            ? data
            : {
                ...data,
                tasks: data.tasks.filter(
                  (task) =>
                    (sprintNumber === undefined || task.sprintNumber === sprintNumber) &&
                    (!assignedCardIds || assignedCardIds.has(task.backendId)),
                ),
              },
        columns,
        addColumn: async (name) => {
          return String((await writeList(() => mutations.create.mutateAsync({ name }))).id);
        },
        renameColumn: async (id, name) => {
          await writeList(() =>
            mutations.update.mutateAsync({ listId: Number(id), changes: { name } }),
          );
        },
        deleteColumn: async (id) => {
          await writeList(() => mutations.remove.mutateAsync(Number(id)));
        },
        moveColumn,
        reorderColumn: (id, direction) =>
          moveColumn(id, columns.findIndex((c) => c.id === id) + direction),
        createTask: async (input) => {
          if (input.checklist.length)
            throw new Error('Add checklist items after creating the task.');
          const changes = taskChangesDto(input);
          if (!changes.assignee_ids?.length) delete changes.assignee_ids;
          await taskWrite({
            type: 'create',
            input: {
              ...changes,
              board_list_id: Number(input.columnId),
              title: input.title,
              ...(sprintNumber !== undefined &&
              sprintNumber !== metadata.data?.current_sprint_number
                ? { sprint_number: sprintNumber }
                : {}),
            },
          });
        },
        updateTask: async (id, changes) => {
          await taskWrite({
            type: 'update',
            id: Number(id),
            changes: taskChangesDto(changes),
          });
        },
        moveTask: async (id, columnId, index) => {
          const listTasks = data.tasks.filter(
            (task) => task.columnId === columnId && task.id !== id,
          );
          const sprintTasks =
            sprintNumber === undefined
              ? listTasks
              : listTasks.filter((task) => task.sprintNumber === sprintNumber);
          const before = index === undefined ? undefined : sprintTasks[Math.max(0, index)];
          const last = sprintTasks.at(-1);
          // Card positions are relative to the full list, including other sprints.
          const position = before
            ? listTasks.indexOf(before)
            : last
              ? listTasks.indexOf(last) + 1
              : listTasks.length;
          await taskWrite({
            type: 'update',
            id: Number(id),
            changes: {
              board_list_id: Number(columnId),
              // The server appends menu transfers to the full list when position is absent.
              ...(index === undefined ? {} : { position }),
            },
          });
        },
        completeTask: async (id, completed) => {
          await taskWrite(
            {
              type: 'update',
              id: Number(id),
              changes: { is_completed: completed },
            },
            capabilities.taskCompletion,
          );
        },
        archiveTask: async (id, archived = true) => {
          await taskWrite({
            type: 'update',
            id: Number(id),
            changes: { is_archived: archived },
          });
        },
        deleteTask: async (id) => {
          await taskWrite({ type: 'delete', id: Number(id) });
        },
        editChecklist: async (id, action) => {
          const toggleOnly =
            action.type === 'update-item' &&
            action.is_completed !== undefined &&
            action.content === undefined;
          await taskWrite(
            { type: 'checklist', id: Number(id), action },
            toggleOnly ? capabilities.checklistToggle : capabilities.checklistManagement,
          );
        },
        addComment: async (id, content) => {
          await taskWrite({ type: 'comment', id: Number(id), content }, capabilities.comments);
        },
        editComment: async (id, commentId, content) => {
          await taskWrite(
            { type: 'edit-comment', id: Number(id), commentId: Number(commentId), content },
            capabilities.comments,
          );
        },
        deleteComment: async (id, commentId) => {
          await taskWrite(
            { type: 'delete-comment', id: Number(id), commentId: Number(commentId) },
            capabilities.comments,
          );
        },
      }
    : undefined;
  return {
    controller,
    ownerId: metadata.data?.owner,
    coverImageId: metadata.data?.cover_image_id ?? null,
    backgroundImageUrl: metadata.data?.background_image_url?.trim() || null,
    isPublic: metadata.data?.is_public ?? false,
    workspace,
    labels,
    members,
    manageable,
    capabilities,
    status,
    options,
    assignedCards: myWork ? assignedCards : undefined,
    mutationError,
    pending: mutations.pending || taskMutations.isPending,
    loading: metadata.isPending || lists.isPending,
    searchResultsReady:
      Boolean(query) &&
      search === query &&
      lists.isSuccess &&
      !lists.isPlaceholderData &&
      lists.fetchStatus === 'idle' &&
      (!myWork || (assignedCards.isSuccess && assignedCards.fetchStatus === 'idle')),
    showingPreviousResults: Boolean(lists.error && displayLists),
    fetching: metadata.isFetching || lists.isFetching || search !== query,
    error: metadata.error ?? lists.error,
    semanticSearchUnavailable:
      useEmbedding && lists.error instanceof ApiError && lists.error.status === 503,
    authenticationRequired: session.authenticationRequired,
    retry: () => {
      void metadata.refetch();
      void lists.refetch();
    },
    refreshColumns: async () => {
      const refreshed = await lists.refetch();
      return (refreshed.data?.lists ?? []).map((list) => ({
        id: String(list.id),
        name: list.name,
      }));
    },
  };
}
