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
import type { SprintTask, TaskInput, TaskLabel } from '../../tasks/public-api';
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
import type { SprintBoardController } from '../types/board-types';

export function useSprintBoard(
  boardId: number,
  filters: BoardFilters,
  {
    sprintNumber,
    dashboardManageable,
  }: { sprintNumber?: number | undefined; dashboardManageable?: boolean } = {},
) {
  const session = useApiSession();
  const identity = useSession();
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
  const status = useBoardStatus(boardId, sprintNumber);
  const members = useBoardMembers(boardId);
  const options = useBoardFilterOptions(boardId);
  const labelsQuery = useQuery({
    queryKey: [...boardKeys.detail(session.scope, boardId), 'card-labels'],
    queryFn: ({ signal }) => cardApi.listLabels(boardId, signal),
    enabled: boardId > 0 && !session.authenticationRequired,
    meta: { private: true },
  });
  const membersQuery = useQuery({
    queryKey: [...boardKeys.detail(session.scope, boardId), 'members'],
    queryFn: ({ signal }) => cardApi.listMembers(boardId, signal),
    enabled: boardId > 0 && !session.authenticationRequired,
    meta: { private: true },
  });
  const mutations = useListMutations(boardId);
  const [mutationError, setMutationError] = useState<unknown>(null);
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
      ? mapBoard(metadata.data, displayLists, workspace.data, {
          ...(labelsQuery.data ? { labels: labelsQuery.data } : {}),
          ...(membersQuery.data ? { members: membersQuery.data } : {}),
        })
      : undefined;
  const columns = data?.columns ?? [];
  const manageable =
    !data?.isArchived &&
    (metadata.data?.owner === Number(identity.accountId) || dashboardManageable === true);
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

  async function invalidateBoard() {
    await queryClient.invalidateQueries({ queryKey: boardKeys.detail(session.scope, boardId) });
  }

  async function moveColumn(id: string, index: number) {
    if (!capabilities.listWrites) throw new ApiError('You cannot manage this board.', 403);
    const currentIndex = columns.findIndex((c) => c.id === id);
    const column = columns[currentIndex];
    const target = columns[index];
    if (!column || !target || currentIndex === index) return;
    await write(() =>
      mutations.update.mutateAsync({ listId: Number(id), changes: { position: target.order } }),
    );
  }

  async function createTask(input: TaskInput): Promise<SprintTask> {
    const created = await write(() => cardApi.create(boardId, toCreateCardDto(input)));
    await invalidateBoard();
    const base: SprintTask = {
      ...input,
      id: String(created.id),
      backendId: created.id,
      columnId: String(created.board_list_id),
      order: created.position,
      comments: [],
      activity: [],
      checklist: [],
      checklists: [],
      attachments: [],
      coverAttachmentId: null,
      startDate: null,
      completed: Boolean(created.completed_at),
      memberIds: created.assignees.map((person) => String(person.id)),
      labelIds: created.labels.map((label) => String(label.id)),
      assigneeId: created.assignees[0] ? String(created.assignees[0].id) : '',
      points: created.story_point,
      dueDate: created.due_date,
      title: created.title,
      description: created.description,
      priority: created.priority,
    };
    return mergeCardDetail(base, created, created.checklist ? [created.checklist] : [], []);
  }

  async function updateTask(id: string, changes: Partial<TaskInput>) {
    const patch = toPatchCardDto(changes);
    if (changes.completed !== undefined) {
      const done = columns.find((column) => column.completion === 'complete');
      const open = columns.find((column) => column.completion === 'unfinished');
      if (changes.completed && done) patch.board_list_id = Number(done.id);
      if (!changes.completed && open) patch.board_list_id = Number(open.id);
    }
    // Checklist/comment/attachment local-only fields are handled by dedicated endpoints.
    const hasCardPatch = Object.keys(patch).length > 0;
    if (hasCardPatch) {
      await write(() => cardApi.patch(Number(id), patch));
    }
    if (changes.checklists) {
      const cardId = Number(id);
      const remote = await write(() => cardApi.listChecklists(cardId));
      const remoteById = new Map(remote.map((checklist) => [String(checklist.id), checklist]));
      const nextIds = new Set(changes.checklists.map((checklist) => checklist.id));
      for (const checklist of remote) {
        if (!nextIds.has(String(checklist.id))) {
          await write(() => cardApi.deleteChecklist(checklist.id));
        }
      }
      for (const checklist of changes.checklists) {
        const existing = remoteById.get(checklist.id);
        let checklistId: number;
        if (!existing) {
          checklistId = (await write(() => cardApi.createChecklist(cardId, checklist.title))).id;
        } else {
          checklistId = existing.id;
          if (existing.title !== checklist.title) {
            await write(() => cardApi.renameChecklist(checklistId, checklist.title));
          }
        }
        const remoteItems = existing?.items ?? [];
        const remoteItemIds = new Map(remoteItems.map((item) => [String(item.id), item]));
        const nextItemIds = new Set(checklist.items.map((item) => item.id));
        for (const item of remoteItems) {
          if (!nextItemIds.has(String(item.id))) {
            await write(() => cardApi.deleteChecklistItem(item.id));
          }
        }
        for (const item of checklist.items) {
          const remoteItem = remoteItemIds.get(item.id);
          if (!remoteItem) {
            await write(() =>
              cardApi.createChecklistItem(checklistId, {
                content: item.label,
                is_completed: item.completed,
              }),
            );
          } else if (
            remoteItem.content !== item.label ||
            remoteItem.is_completed !== item.completed
          ) {
            await write(() =>
              cardApi.patchChecklistItem(remoteItem.id, {
                content: item.label,
                is_completed: item.completed,
              }),
            );
          }
        }
      }
    }
    await invalidateBoard();
    await queryClient.invalidateQueries({
      queryKey: [...boardKeys.detail(session.scope, boardId), 'card', id],
    });
  }

  async function moveTask(id: string, columnId: string, index: number) {
    await write(() =>
      cardApi.patch(Number(id), {
        board_list_id: Number(columnId),
        position: Math.max(0, index),
      }),
    );
    await invalidateBoard();
  }

  async function invalidateCard(id: string) {
    await queryClient.invalidateQueries({
      queryKey: [...boardKeys.detail(session.scope, boardId), 'card', id],
    });
  }

  async function addComment(id: string, body: string) {
    await write(() => cardApi.addComment(Number(id), body));
    await invalidateCard(id);
  }

  async function editComment(taskId: string, commentId: string, body: string) {
    await write(() => cardApi.editComment(Number(commentId), body));
    await invalidateCard(taskId);
  }

  async function deleteComment(taskId: string, commentId: string) {
    await write(() => cardApi.deleteComment(Number(commentId)));
    await invalidateCard(taskId);
  }

  async function setLabels(next: TaskLabel[]) {
    const current = labelsQuery.data ?? [];
    const currentIds = new Set(current.map((label) => String(label.id)));
    const nextIds = new Set(next.map((label) => label.id));
    for (const label of next) {
      if (!currentIds.has(label.id)) {
        await write(() => cardApi.createLabel(boardId, label.name));
      } else {
        const existing = current.find((item) => String(item.id) === label.id);
        if (existing && existing.name !== label.name) {
          await write(() => cardApi.renameLabel(boardId, Number(label.id), label.name));
        }
      }
    }
    for (const label of current) {
      if (!nextIds.has(String(label.id))) {
        await write(() => cardApi.deleteLabel(boardId, label.id));
      }
    }
    await queryClient.invalidateQueries({
      queryKey: [...boardKeys.detail(session.scope, boardId), 'card-labels'],
    });
  }

  const controller: SprintBoardController | undefined = data
    ? {
        data:
          sprintNumber === undefined
            ? data
            : {
                ...data,
                tasks: data.tasks.filter((task) => task.sprintNumber === sprintNumber),
              },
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
      void labelsQuery.refetch();
      void membersQuery.refetch();
    },
  };
}

/** Load checklist + comments for an opened API card. */
export function useCardDetails(boardId: number, cardId: number | null, enabled: boolean) {
  const session = useApiSession();
  return useQuery({
    queryKey: [...boardKeys.detail(session.scope, boardId), 'card', String(cardId ?? '')],
    queryFn: async ({ signal }) => {
      const id = Number(cardId);
      const [detail, checklists, comments] = await Promise.all([
        cardApi.get(id, signal),
        cardApi.listChecklists(id, signal),
        cardApi.listComments(id, signal),
      ]);
      return { detail, checklists, comments };
    },
    enabled:
      enabled &&
      cardId !== null &&
      Number.isSafeInteger(cardId) &&
      cardId > 0 &&
      !session.authenticationRequired,
    meta: { private: true },
  });
}

export { mergeCardDetail };
