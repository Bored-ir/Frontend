import { useDashboard } from '../../catalog/catalog';
import { useSession, getSessionSnapshot, privateKey } from '../../../shared/api/session';
import { useTaskOperations, useTaskLabels, taskChangesDto, type TaskChange } from '../../tasks/api';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useApiSession } from '../../../shared/api/session';
import { ApiError } from '../../../shared/api/http';
import { boardCapabilities } from '../lib/board-capabilities';
import { mapBoard } from '../api/board-adapters';
import type { KanbanDto } from '../api/board-schemas';
import type { BoardFilters } from '../api/board-api';
import {
  useBoard,
  useBoardMembers,
  useBoardWorkspace,
  boardKeys,
  useBoardLists,
  useBoardStatus,
  useBoardFilterOptions,
  useListMutations,
} from './useBoardQueries';
import type { TaskInput } from '../../tasks/public-api';
import type { SprintBoardController } from '../types/board-types';

function withoutAssignments(input: Partial<TaskInput>): Partial<TaskInput> {
  const changes = { ...input };
  delete changes.assigneeId;
  delete changes.assigneeIds;
  return changes;
}

export function useSprintBoard(boardId: number, filters: BoardFilters) {
  const session = useApiSession();
  const identity = useSession();
  const dashboard = useDashboard();
  const labels = useTaskLabels(boardId);
  const busy = useRef(false);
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
      ? mapBoard(metadata.data, displayLists, workspace.data)
      : undefined;
  const columns = data?.columns ?? [];
  const manageable =
    !data?.isArchived &&
    (metadata.data?.owner === Number(identity.accountId) ||
      dashboard.data?.groups.some((workspace) =>
        workspace.boards.some(
          (board) => board.id === boardId && board.accessLabel === 'manageable',
        ),
      ) === true);
  const capabilities = boardCapabilities('api', manageable, data?.isArchived);
  const taskMutations = useTaskOperations(boardId, async (change: TaskChange) => {
    if (session.scope !== getSessionSnapshot()) return;
    if (change.type === 'saved')
      queryClient.setQueriesData<KanbanDto>(
        { queryKey: [...boardKeys.detail(session.scope, boardId), 'lists'] },
        (previous) => {
          if (!previous) return previous;
          const card = change.card;
          const existing = previous.lists
            .flatMap((list) => list.cards)
            .find((entry) => entry.id === card.id);
          if (!existing) return previous;
          const updated = {
            ...existing,
            title: card.title,
            description: card.description ?? existing.description,
            priority: card.priority ?? existing.priority,
            assignees: card.assignees,
            labels: card.labels,
            story_point: card.story_point === undefined ? existing.story_point : card.story_point,
            due_date: card.due_date === undefined ? existing.due_date : card.due_date,
            completed_at: card.completed_at,
            is_completed: card.is_completed ?? existing.is_completed,
            position: card.position ?? existing.position,
            updated_at: card.updated_at,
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
                  cards: list.cards.filter((card) => card.id !== change.id),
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
  async function moveColumn(id: string, index: number) {
    if (!capabilities.listWrites) throw new ApiError('You cannot manage this board.', 403);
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
        addColumn: async (name) => {
          if (!capabilities.listWrites) throw new ApiError('Permission denied.', 403);
          return String((await write(() => mutations.create.mutateAsync({ name }))).id);
        },
        renameColumn: async (id, name) => {
          if (!capabilities.listWrites) throw new ApiError('Permission denied.', 403);
          await write(() =>
            mutations.update.mutateAsync({ listId: Number(id), changes: { name } }),
          );
        },
        deleteColumn: async (id) => {
          if (!capabilities.listWrites) throw new ApiError('Permission denied.', 403);
          await write(() => mutations.remove.mutateAsync(Number(id)));
        },
        moveColumn,
        reorderColumn: (id, direction) =>
          moveColumn(id, columns.findIndex((c) => c.id === id) + direction),
        createTask: async (input) => {
          if (input.assigneeIds?.length || input.assigneeId)
            throw new Error('Assignment changes require a documented roster user ID.');
          if (input.checklist.length)
            throw new Error('Add checklist items after creating the task.');
          await taskWrite({
            type: 'create',
            input: {
              ...taskChangesDto(withoutAssignments(input)),
              board_list_id: Number(input.columnId),
              title: input.title,
            },
          });
        },
        updateTask: async (id, changes) => {
          const current = data.tasks.find((task) => task.id === id);
          const assignmentIds =
            changes.assigneeIds ??
            (changes.assigneeId !== undefined
              ? changes.assigneeId
                ? [changes.assigneeId]
                : []
              : undefined);
          const unchanged =
            assignmentIds &&
            current &&
            assignmentIds.length === (current.assigneeIds ?? []).length &&
            assignmentIds.every((personId) => current.assigneeIds?.includes(personId));
          if (assignmentIds?.length && !unchanged)
            throw new Error('Assignment changes require a documented roster user ID.');
          await taskWrite({
            type: 'update',
            id: Number(id),
            changes: taskChangesDto(unchanged ? withoutAssignments(changes) : changes),
          });
        },
        moveTask: async (id, columnId, index) => {
          const count = data.tasks.filter(
            (task) => task.columnId === columnId && task.id !== id,
          ).length;
          await taskWrite({
            type: 'update',
            id: Number(id),
            changes: {
              board_list_id: Number(columnId),
              position: Math.max(0, Math.min(index, count)),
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
    workspace,
    labels,
    members,
    manageable,
    capabilities,
    status,
    options,
    mutationError,
    pending: mutations.pending || taskMutations.isPending,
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
