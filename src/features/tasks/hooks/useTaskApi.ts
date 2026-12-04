import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useApiSession,
  getSessionSnapshot,
  isAuthenticationRequired,
} from '../../../shared/api/session';
import { taskApi } from '../api/task-api';
import type {
  CreateTaskDto,
  UpdateTaskDto,
  TaskDetailDto,
  TaskCommentDto,
} from '../api/task-schemas';
import type { TaskChecklistAction } from '../types/task-types';

export const taskKeys = {
  board: (scope: string, boardId: number) => ['private', scope, 'tasks', boardId] as const,
  detail: (scope: string, boardId: number, id: number) =>
    [...taskKeys.board(scope, boardId), id, 'detail'] as const,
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
  return { detail, comments, attachments };
}
export function useTaskLabels(boardId: number) {
  const session = useApiSession();
  return useQuery({
    queryKey: taskKeys.labels(session.scope, boardId),
    queryFn: ({ signal }) => taskApi.labels(boardId, signal),
    enabled: !session.authenticationRequired,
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
  | { type: 'resources'; id: number };

/** Confirmed writes only. Every write is serialized by the board controller, without automatic retry. */
export function useTaskOperations(
  boardId: number,
  onChanged: (change: TaskChange) => Promise<void>,
) {
  const client = useQueryClient();
  const { scope } = useApiSession();
  const active = () => scope === getSessionSnapshot() && !isAuthenticationRequired();
  function setChecklist(id: number, update: (card: TaskDetailDto) => TaskDetailDto) {
    if (active())
      client.setQueryData<TaskDetailDto>(taskKeys.detail(scope, boardId, id), (card) =>
        card ? update(card) : card,
      );
  }
  function setComments(id: number, update: (comments: TaskCommentDto[]) => TaskCommentDto[]) {
    if (active())
      client.setQueryData<TaskCommentDto[]>(taskKeys.comments(scope, boardId, id), (comments) =>
        update(comments ?? []),
      );
  }
  const mutation = useMutation({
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
          if (action.type === 'create' || action.type === 'rename') {
            const checklist =
              action.type === 'create'
                ? await taskApi.createChecklist(operation.id, action.title)
                : await taskApi.renameChecklist(action.id, action.title);
            setChecklist(operation.id, (card) => ({ ...card, checklist }));
          } else if (action.type === 'remove') {
            await taskApi.removeChecklist(action.id);
            setChecklist(operation.id, (card) => ({ ...card, checklist: null }));
          } else if (action.type === 'add-item') {
            const item = await taskApi.addItem(action.id, { content: action.content });
            setChecklist(operation.id, (card) => ({
              ...card,
              checklist: card.checklist
                ? { ...card.checklist, items: [...card.checklist.items, item] }
                : null,
            }));
          } else if (action.type === 'update-item') {
            const item = await taskApi.updateItem(action.id, {
              ...(action.content !== undefined ? { content: action.content } : {}),
              ...(action.is_completed !== undefined ? { is_completed: action.is_completed } : {}),
            });
            setChecklist(operation.id, (card) => ({
              ...card,
              checklist: card.checklist
                ? {
                    ...card.checklist,
                    items: card.checklist.items.map((entry) =>
                      entry.id === item.id ? item : entry,
                    ),
                  }
                : null,
            }));
          } else {
            await taskApi.removeItem(action.id);
            setChecklist(operation.id, (card) => ({
              ...card,
              checklist: card.checklist
                ? {
                    ...card.checklist,
                    items: card.checklist.items.filter((entry) => entry.id !== action.id),
                  }
                : null,
            }));
          }
          break;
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
