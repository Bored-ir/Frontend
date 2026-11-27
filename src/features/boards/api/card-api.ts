import { z } from 'zod/mini';
import { apiRequest } from '../../../shared/api/http';
import { integerId, parseResponse } from './board-schemas';
import {
  boardMemberSchema,
  cardChecklistSchema,
  cardLabelSchema,
  checklistItemSchema,
  commentRequestSchema,
  commentSchema,
  createCardSchema,
  createChecklistItemSchema,
  createChecklistSchema,
  createLabelSchema,
  detailCardSchema,
  patchCardSchema,
  patchChecklistItemSchema,
  patchChecklistSchema,
  patchCommentSchema,
  patchLabelSchema,
  type CreateCardDto,
  type PatchCardDto,
} from './card-schemas';

const cardPath = (cardId: number) => `/api/boards/cards/${integerId.parse(cardId)}/`;
const boardPath = (boardId: number) => `/api/boards/${integerId.parse(boardId)}/`;

export const cardApi = {
  get: async (cardId: number, signal?: AbortSignal) =>
    parseResponse(
      detailCardSchema,
      await apiRequest(cardPath(cardId), {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    ),
  create: async (boardId: number, input: CreateCardDto) =>
    parseResponse(
      detailCardSchema,
      await apiRequest(`${boardPath(boardId)}cards/`, {
        method: 'POST',
        auth: 'protected',
        body: createCardSchema.parse(input),
      }),
    ),
  patch: async (cardId: number, input: PatchCardDto) =>
    parseResponse(
      detailCardSchema,
      await apiRequest(cardPath(cardId), {
        method: 'PATCH',
        auth: 'protected',
        body: patchCardSchema.parse(input),
      }),
    ),
  remove: async (cardId: number) => {
    await apiRequest(cardPath(cardId), { method: 'DELETE', auth: 'protected' });
  },
  listChecklists: async (cardId: number, signal?: AbortSignal) => {
    const raw = await apiRequest(`${cardPath(cardId)}checklist/`, {
      auth: 'protected',
      ...(signal ? { signal } : {}),
    });
    // API may return one checklist object or a list depending on revision.
    if (Array.isArray(raw)) return parseResponse(z.array(cardChecklistSchema), raw);
    if (raw == null) return [];
    return [parseResponse(cardChecklistSchema, raw)];
  },
  createChecklist: async (cardId: number, title: string) =>
    parseResponse(
      cardChecklistSchema,
      await apiRequest(`${cardPath(cardId)}checklist/`, {
        method: 'POST',
        auth: 'protected',
        body: createChecklistSchema.parse({ title }),
      }),
    ),
  renameChecklist: async (checklistId: number, title: string) =>
    parseResponse(
      cardChecklistSchema,
      await apiRequest(`/api/boards/checklists/${integerId.parse(checklistId)}/`, {
        method: 'PATCH',
        auth: 'protected',
        body: patchChecklistSchema.parse({ title }),
      }),
    ),
  deleteChecklist: async (checklistId: number) => {
    await apiRequest(`/api/boards/checklists/${integerId.parse(checklistId)}/`, {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  createChecklistItem: async (
    checklistId: number,
    input: { content: string; is_completed?: boolean },
  ) =>
    parseResponse(
      checklistItemSchema,
      await apiRequest(`/api/boards/checklists/${integerId.parse(checklistId)}/items/`, {
        method: 'POST',
        auth: 'protected',
        body: createChecklistItemSchema.parse(input),
      }),
    ),
  patchChecklistItem: async (
    itemId: number,
    input: { content?: string; is_completed?: boolean },
  ) =>
    parseResponse(
      checklistItemSchema,
      await apiRequest(`/api/boards/checklist-items/${integerId.parse(itemId)}/`, {
        method: 'PATCH',
        auth: 'protected',
        body: patchChecklistItemSchema.parse(input),
      }),
    ),
  deleteChecklistItem: async (itemId: number) => {
    await apiRequest(`/api/boards/checklist-items/${integerId.parse(itemId)}/`, {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  listComments: async (cardId: number, signal?: AbortSignal) =>
    parseResponse(
      z.array(commentSchema),
      await apiRequest(`${cardPath(cardId)}comments/`, {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    ),
  addComment: async (cardId: number, content: string) =>
    parseResponse(
      commentSchema,
      await apiRequest(`${cardPath(cardId)}comments/`, {
        method: 'POST',
        auth: 'protected',
        body: commentRequestSchema.parse({ content }),
      }),
    ),
  editComment: async (commentId: number, content: string) =>
    parseResponse(
      commentSchema,
      await apiRequest(`/api/boards/comments/${integerId.parse(commentId)}/`, {
        method: 'PATCH',
        auth: 'protected',
        body: patchCommentSchema.parse({ content }),
      }),
    ),
  deleteComment: async (commentId: number) => {
    await apiRequest(`/api/boards/comments/${integerId.parse(commentId)}/`, {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  listLabels: async (boardId: number, signal?: AbortSignal) =>
    parseResponse(
      z.array(cardLabelSchema),
      await apiRequest(`${boardPath(boardId)}card-labels/`, {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    ),
  createLabel: async (boardId: number, name: string) =>
    parseResponse(
      cardLabelSchema,
      await apiRequest(`${boardPath(boardId)}card-labels/`, {
        method: 'POST',
        auth: 'protected',
        body: createLabelSchema.parse({ name }),
      }),
    ),
  renameLabel: async (boardId: number, labelId: number, name: string) =>
    parseResponse(
      cardLabelSchema,
      await apiRequest(`${boardPath(boardId)}card-labels/${integerId.parse(labelId)}/`, {
        method: 'PATCH',
        auth: 'protected',
        body: patchLabelSchema.parse({ name }),
      }),
    ),
  deleteLabel: async (boardId: number, labelId: number) => {
    await apiRequest(`${boardPath(boardId)}card-labels/${integerId.parse(labelId)}/`, {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  listMembers: async (boardId: number, signal?: AbortSignal) =>
    parseResponse(
      z.array(boardMemberSchema),
      await apiRequest(`${boardPath(boardId)}members/`, {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    ),
};
