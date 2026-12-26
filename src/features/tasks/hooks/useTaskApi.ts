import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useApiSession,
  getSessionSnapshot,
  isAuthenticationRequired,
} from '../../../shared/api/session';
import { taskApi } from '../api/task-api';
import { monitoringMeta } from '../../../shared/monitoring/report';
import { normalizeTaskChecklists } from '../api/task-schemas';
import type {
  CreateTaskDto,
  UpdateTaskDto,
  TaskDetailDto,
  TaskCommentDto,
  TaskChecklistDto,
} from '../api/task-schemas';
import type { TaskChecklistAction } from '../types/task-types';

export const taskKeys = {
  board: (scope: string, boardId: number) => ['private', scope, 'tasks', boardId] as const,
  detail: (scope: string, boardId: number, id: number) =>
    [...taskKeys.board(scope, boardId), id, 'detail'] as const,
  checklists: (scope: string, boardId: number, id: number) =>
    [...taskKeys.board(scope, boardId), id, 'checklists'] as const,
  comments: (scope: string, boardId: number, id: number) =>
    [...taskKeys.board(scope, boardId), id, 'comments'] as const,
  attachments: (scope: string, boardId: number, id: number) =>
    [...taskKeys.board(scope, boardId), id, 'attachments'] as const,
  labels: (scope: string, boardId: number) =>
    [...taskKeys.board(scope, boardId), 'labels'] as const,
};
export function useTaskDetails(boardId: number, id: number | null) {
  const session = useApiSession();
  const enabled = id !== null && id > 0 && !session.authenticationRequired;
  const detail = useQuery({
    queryKey: taskKeys.detail(session.scope, boardId, id ?? 0),
    queryFn: ({ signal }) => taskApi.detail(boardId, id ?? 0, signal),
    enabled,
    meta: { private: true, ...monitoringMeta('task.load') },
  });
  const checklists = useQuery({
    queryKey: taskKeys.checklists(session.scope, boardId, id ?? 0),
    queryFn: ({ signal }) => taskApi.listChecklists(id ?? 0, signal),
    enabled,
    retry: 1,
    meta: { private: true },
  });
  const comments = useQuery({
    queryKey: taskKeys.comments(session.scope, boardId, id ?? 0),
    queryFn: ({ signal }) => taskApi.comments(id ?? 0, signal),
    enabled,
    meta: { private: true },
  });
  const attachments = useQuery({
    queryKey: taskKeys.attachments(session.scope, boardId, id ?? 0),
    queryFn: ({ signal }) => taskApi.attachments(id ?? 0, signal),
    enabled,
    meta: { private: true },
  });
  return { detail, checklists, comments, attachments };
}
export function useTaskLabels(boardId: number, enabled = true) {
  const session = useApiSession();
  return useQuery({
    queryKey: taskKeys.labels(session.scope, boardId),
    queryFn: ({ signal }) => taskApi.labels(boardId, signal),
    enabled: enabled && !session.authenticationRequired,
    meta: { private: true },
  });
}
type Operation =
  | { type: 'create'; input: CreateTaskDto }
  | { type: 'update'; id: number; changes: UpdateTaskDto }
  | { type: 'delete'; id: number }
  | { type: 'checklist'; id: number; action: TaskChecklistAction }
  | { type: 'comment'; id: number; content: string }
  | { type: 'edit-comment'; id: number; commentId: number; content: string }
  | { type: 'delete-comment'; id: number; commentId: number };
export type TaskChange =
  | { type: 'saved'; card: TaskDetailDto }
  | { type: 'deleted'; id: number }
  | { type: 'resources'; id: number }
  | { type: 'checklists'; id: number };

/** Confirmed writes only. Every write is serialized by the board controller, without automatic retry. */
export function useTaskOperations(
  boardId: number,
  onChanged: (change: TaskChange) => Promise<void>,
) {
  const client = useQueryClient();
  const { scope } = useApiSession();
  const active = () => scope === getSessionSnapshot() && !isAuthenticationRequired();
  async function setChecklists(
    id: number,
    update: (list: TaskChecklistDto[]) => TaskChecklistDto[],
  ) {
    if (!active()) return;
    const detailKey = taskKeys.detail(scope, boardId, id);
    const listKey = taskKeys.checklists(scope, boardId, id);
    // A GET that started before the write must not overwrite the confirmed result.
    await client.cancelQueries({ queryKey: listKey, exact: true });
    if (!active()) return;
    const detail = client.getQueryData<TaskDetailDto>(detailKey);
    const cached = client.getQueryData<TaskChecklistDto[]>(listKey);
    const next = update(cached ?? (detail ? normalizeTaskChecklists(detail) : []));
    client.setQueryData<TaskDetailDto>(detailKey, (card) =>
      card ? { ...card, checklist: next[0] ?? null, checklists: next } : card,
    );
    client.setQueryData<TaskChecklistDto[]>(listKey, next);
  }
  function setComments(id: number, update: (comments: TaskCommentDto[]) => TaskCommentDto[]) {
    if (active())
      client.setQueryData<TaskCommentDto[]>(taskKeys.comments(scope, boardId, id), (comments) =>
        update(comments ?? []),
      );
  }
  const mutation = useMutation({
    meta: monitoringMeta('task.write'),
    mutationFn: async (operation: Operation): Promise<TaskChange> => {
      switch (operation.type) {
        case 'create':
          return { type: 'saved', card: await taskApi.create(boardId, operation.input) };
        case 'update':
          return {
            type: 'saved',
            card: await taskApi.update(boardId, operation.id, operation.changes),
          };
        case 'delete':
          await taskApi.remove(operation.id);
          return { type: 'deleted', id: operation.id };
        case 'comment': {
          const comment = await taskApi.addComment(operation.id, operation.content);
          setComments(operation.id, (comments) => [...comments, comment]);
          break;
        }
        case 'edit-comment': {
          const comment = await taskApi.editComment(operation.commentId, operation.content);
          setComments(operation.id, (comments) =>
            comments.map((entry) => (entry.id === comment.id ? comment : entry)),
          );
          break;
        }
        case 'delete-comment':
          await taskApi.removeComment(operation.commentId);
          setComments(operation.id, (comments) =>
            comments.filter((entry) => entry.id !== operation.commentId),
          );
          break;
        case 'checklist': {
          const action = operation.action;
          if (action.type === 'create') {
            const checklist = await taskApi.createChecklist(operation.id, action.title);
            await setChecklists(operation.id, (list) =>
              list.some((entry) => entry.id === checklist.id) ? list : [...list, checklist],
            );
          } else if (action.type === 'rename') {
            const checklist = await taskApi.renameChecklist(action.id, action.title);
            await setChecklists(operation.id, (list) =>
              list.map((entry) => (entry.id === checklist.id ? checklist : entry)),
            );
          } else if (action.type === 'remove') {
            await taskApi.removeChecklist(action.id);
            await setChecklists(operation.id, (list) =>
              list.filter((entry) => entry.id !== action.id),
            );
          } else if (action.type === 'add-item') {
            const item = await taskApi.addItem(action.id, { content: action.content });
            await setChecklists(operation.id, (list) =>
              list.map((entry) =>
                entry.id === action.id ? { ...entry, items: [...entry.items, item] } : entry,
              ),
            );
          } else if (action.type === 'update-item') {
            const item = await taskApi.updateItem(action.id, {
              ...(action.content !== undefined ? { content: action.content } : {}),
              ...(action.is_completed !== undefined ? { is_completed: action.is_completed } : {}),
            });
            await setChecklists(operation.id, (list) =>
              list.map((entry) => ({
                ...entry,
                items: entry.items.map((row) => (row.id === item.id ? item : row)),
              })),
            );
          } else {
            await taskApi.removeItem(action.id);
            await setChecklists(operation.id, (list) =>
              list.map((entry) => ({
                ...entry,
                items: entry.items.filter((row) => row.id !== action.id),
              })),
            );
          }
          return { type: 'checklists', id: operation.id };
        }
      }
      return { type: 'resources', id: operation.id };
    },
    retry: false,
    onSuccess: async (change) => {
      if (!active()) return;
      if (change.type === 'saved')
        client.setQueryData(taskKeys.detail(scope, boardId, change.card.id), change.card);
      if (change.type === 'deleted')
        client.removeQueries({ queryKey: [...taskKeys.board(scope, boardId), change.id] });
      if (change.type === 'resources') {
        await client.invalidateQueries({
          queryKey: [...taskKeys.board(scope, boardId), change.id],
        });
      }
      if (active()) await onChanged(change);
    },
  });
  return mutation;
}
