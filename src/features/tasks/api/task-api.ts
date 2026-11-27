import { z } from 'zod/mini';
import { apiRequest } from '../../../shared/api/http';
import {
  taskEntityId,
  taskDetailSchema,
  createTaskSchema,
  updateTaskSchema,
  taskChecklistSchema,
  checklistItemSchema,
  createChecklistItemSchema,
  updateChecklistItemSchema,
  checklistTitleSchema,
  taskCommentSchema,
  commentInputSchema,
  taskLabelSchema,
  type CreateTaskDto,
  type UpdateTaskDto,
  type ChecklistItemInput,
  type ChecklistItemChanges,
} from './task-schemas';

const cardPath = (id: number) => `/api/boards/cards/${taskEntityId.parse(id)}/`;
const checklistPath = (id: number) => `/api/boards/checklists/${taskEntityId.parse(id)}/`;
const itemPath = (id: number) => `/api/boards/checklist-items/${taskEntityId.parse(id)}/`;
const commentPath = (id: number) => `/api/boards/comments/${taskEntityId.parse(id)}/`;
const request = (
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
  signal?: AbortSignal,
) =>
  apiRequest(path, {
    auth: 'protected',
    method,
    ...(body === undefined ? {} : { body }),
    ...(signal ? { signal } : {}),
  });
function parse<T>(schema: z.ZodMiniType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new Error(
      'The task API returned an unexpected response. Refresh and report this contract mismatch.',
    );
  return result.data;
}
function identity(expected: number, actual: number) {
  if (expected !== actual) throw new Error('The task API returned a different resource identity.');
}
async function cardResult(boardId: number, value: unknown, cardId?: number) {
  const card = parse(taskDetailSchema, value);
  identity(boardId, card.board_id);
  if (cardId !== undefined) identity(cardId, card.id);
  return card;
}
export const taskApi = {
  detail: async (boardId: number, id: number, signal?: AbortSignal) =>
    cardResult(boardId, await request(cardPath(id), 'GET', undefined, signal), id),
  create: async (boardId: number, input: CreateTaskDto) =>
    cardResult(
      boardId,
      await request(
        `/api/boards/${taskEntityId.parse(boardId)}/cards/`,
        'POST',
        createTaskSchema.parse(input),
      ),
    ),
  update: async (boardId: number, id: number, input: UpdateTaskDto) =>
    cardResult(boardId, await request(cardPath(id), 'PATCH', updateTaskSchema.parse(input)), id),
  remove: async (id: number) => {
    await request(cardPath(id), 'DELETE');
  },
  labels: async (boardId: number, signal?: AbortSignal) =>
    parse(
      z.array(taskLabelSchema),
      await request(
        `/api/boards/${taskEntityId.parse(boardId)}/card-labels/`,
        'GET',
        undefined,
        signal,
      ),
    ),
  createChecklist: async (cardId: number, title: string) =>
    parse(
      taskChecklistSchema,
      await request(`${cardPath(cardId)}checklist/`, 'POST', checklistTitleSchema.parse({ title })),
    ),
  renameChecklist: async (id: number, title: string) => {
    const result = parse(
      taskChecklistSchema,
      await request(checklistPath(id), 'PATCH', checklistTitleSchema.parse({ title })),
    );
    identity(id, result.id);
    return result;
  },
  removeChecklist: async (id: number) => {
    await request(checklistPath(id), 'DELETE');
  },
  addItem: async (checklistId: number, input: ChecklistItemInput) =>
    parse(
      checklistItemSchema,
      await request(
        `${checklistPath(checklistId)}items/`,
        'POST',
        createChecklistItemSchema.parse(input),
      ),
    ),
  updateItem: async (id: number, input: ChecklistItemChanges) => {
    const result = parse(
      checklistItemSchema,
      await request(itemPath(id), 'PATCH', updateChecklistItemSchema.parse(input)),
    );
    identity(id, result.id);
    return result;
  },
  removeItem: async (id: number) => {
    await request(itemPath(id), 'DELETE');
  },
  comments: async (cardId: number, signal?: AbortSignal) =>
    parse(
      z.array(taskCommentSchema),
      await request(`${cardPath(cardId)}comments/`, 'GET', undefined, signal),
    ),
  addComment: async (cardId: number, content: string) =>
    parse(
      taskCommentSchema,
      await request(`${cardPath(cardId)}comments/`, 'POST', commentInputSchema.parse({ content })),
    ),
  editComment: async (id: number, content: string) => {
    const result = parse(
      taskCommentSchema,
      await request(commentPath(id), 'PATCH', commentInputSchema.parse({ content })),
    );
    identity(id, result.id);
    return result;
  },
  // DELETE is documented at this path, but its copied response text is inconsistent.
  // No response fields are consumed; HTTP failure still rejects the operation.
  removeComment: async (id: number) => {
    await request(commentPath(id), 'DELETE');
  },
};
