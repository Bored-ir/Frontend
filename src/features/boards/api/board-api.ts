import { z } from 'zod/mini';
import { apiRequest, type HttpRequestOptions } from '../../../shared/api/http';
import {
  boardSchema,
  boardMemberSchema,
  invitationPhoneSchema,
  invitationCreatedSchema,
  workspaceSchema,
  boardListSchema,
  kanbanSchema,
  filterOptionsSchema,
  boardStatusSchema,
  createListSchema,
  updateListSchema,
  updateBoardCoverSchema,
  updateBoardSchema,
  updateMemberRoleSchema,
  integerId,
  parseResponse,
  type CreateListDto,
  type EditableMemberRole,
  type UpdateBoardDto,
  type UpdateListDto,
} from './board-schemas';
import type { TaskPriority } from '../../../shared/lib/task-priority';

export type BoardFilters = {
  search?: string;
  use_embedding?: boolean;
  priority?: TaskPriority | '';
  label?: string;
  story_point?: number | null;
};
const boardPath = (id: number) => `/api/boards/${integerId.parse(id)}/`;
const protectedRead = (path: string, signal?: AbortSignal, query?: HttpRequestOptions['query']) =>
  apiRequest(path, {
    auth: 'protected',
    ...(signal ? { signal } : {}),
    ...(query ? { query } : {}),
  });
function ensureIdentity(expected: number, actual: number) {
  if (expected !== actual) throw new Error('The server returned a different resource identity.');
}
const cardIdentitySchema = z.object({ id: integerId, board_id: integerId });

export const boardApi = {
  members: async (id: number, signal?: AbortSignal) =>
    parseResponse(
      z.array(boardMemberSchema),
      await protectedRead(`${boardPath(id)}members/`, signal),
    ),
  invite: async (id: number, phone: string) =>
    parseResponse(
      invitationCreatedSchema,
      await apiRequest(`${boardPath(id)}invitations/`, {
        method: 'POST',
        auth: 'protected',
        body: { phone_number: invitationPhoneSchema.parse(phone) },
      }),
    ),
  workspace: async (id: number, signal?: AbortSignal) => {
    const workspace = parseResponse(
      workspaceSchema,
      await protectedRead(`/api/boards/workspaces/${integerId.parse(id)}/`, signal),
    );
    ensureIdentity(id, workspace.id);
    return workspace;
  },
  list: async (signal?: AbortSignal) =>
    parseResponse(z.array(boardSchema), await protectedRead('/api/boards/', signal)),
  detail: async (id: number, signal?: AbortSignal) => {
    const board = parseResponse(boardSchema, await protectedRead(boardPath(id), signal));
    ensureIdentity(id, board.id);
    return board;
  },
  lists: async (id: number, filters: BoardFilters, signal?: AbortSignal) => {
    const result = parseResponse(
      kanbanSchema,
      await protectedRead(`${boardPath(id)}lists/`, signal, filters),
    );
    ensureIdentity(id, result.board.id);
    return result;
  },
  assignedCardIds: async (id: number, signal?: AbortSignal) => {
    const cards = parseResponse(
      z.array(cardIdentitySchema),
      await protectedRead(`${boardPath(id)}cards/`, signal, { assigned_to_me: true }),
    );
    return cards.map((card) => {
      ensureIdentity(id, card.board_id);
      return card.id;
    });
  },
  filters: async (id: number, signal?: AbortSignal) => {
    const result = parseResponse(
      filterOptionsSchema,
      await protectedRead(`${boardPath(id)}filters/`, signal),
    );
    ensureIdentity(id, result.board_id);
    return result;
  },
  status: async (id: number, signal?: AbortSignal, sprintNumber?: number) => {
    const result = parseResponse(
      boardStatusSchema,
      await protectedRead(`${boardPath(id)}status/`, signal, { sprint_number: sprintNumber }),
    );
    ensureIdentity(id, result.board_id);
    if (sprintNumber !== undefined && result.sprint_number !== sprintNumber)
      throw new Error('The server returned status for a different sprint.');
    return result;
  },
  createList: async (id: number, input: CreateListDto) =>
    parseResponse(
      boardListSchema,
      await apiRequest(`${boardPath(id)}lists/`, {
        method: 'POST',
        auth: 'protected',
        body: createListSchema.parse(input),
      }),
    ),
  updateList: async (id: number, listId: number, input: UpdateListDto) => {
    const result = parseResponse(
      boardListSchema,
      await apiRequest(`${boardPath(id)}lists/${integerId.parse(listId)}/`, {
        method: 'PATCH',
        auth: 'protected',
        body: updateListSchema.parse(input),
      }),
    );
    ensureIdentity(listId, result.id);
    return result;
  },
  deleteList: async (id: number, listId: number) => {
    await apiRequest(`${boardPath(id)}lists/${integerId.parse(listId)}/`, {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  updateMemberRole: async (id: number, memberId: number, role: EditableMemberRole) => {
    await apiRequest(`${boardPath(id)}members/${integerId.parse(memberId)}/role/`, {
      method: 'PATCH',
      auth: 'protected',
      body: updateMemberRoleSchema.parse({ role }),
    });
  },
  deleteBoard: async (id: number) => {
    await apiRequest(`${boardPath(id)}delete/`, {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  exportJson: async (id: number, range?: { start_sprint: number; end_sprint: number }) => {
    return apiRequest(`${boardPath(id)}export/json/`, {
      method: 'GET',
      auth: 'protected',
      ...(range ? { query: range } : {}),
    });
  },
  updateCoverImage: async (id: number, coverImageId: number | null) => {
    return parseResponse(
      boardSchema,
      await apiRequest(`${boardPath(id)}update/`, {
        method: 'PATCH',
        auth: 'protected',
        body: updateBoardCoverSchema.parse({ cover_image_id: coverImageId }),
      }),
    );
  },
  updateBoard: async (id: number, input: UpdateBoardDto) => {
    return parseResponse(
      boardSchema,
      await apiRequest(`${boardPath(id)}update/`, {
        method: 'PATCH',
        auth: 'protected',
        body: updateBoardSchema.parse(input),
      }),
    );
  },
};
