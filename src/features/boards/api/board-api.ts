import { z } from 'zod/mini';
import { getApiBaseUrl } from '../../../shared/config/env';
import {
  ApiError,
  apiRequest,
  messageFromApiBody,
  type ApiErrorBody,
  type HttpRequestOptions,
} from '../../../shared/api/http';
import { getAccessToken, getSession } from '../../../shared/api/session';
import { normalizeBoardBackgroundFile } from '../lib/board-theme';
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
  updateBoardVisibilitySchema,
  updateMemberRoleSchema,
  integerId,
  parseResponse,
  type CreateListDto,
  type EditableMemberRole,
  type UpdateBoardDto,
  type UpdateListDto,
} from './board-schemas';
import { boardCardListItemSchema } from './card-schemas';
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
  listCards: async (id: number, signal?: AbortSignal) => {
    const cards = parseResponse(
      z.array(boardCardListItemSchema),
      await protectedRead(`${boardPath(id)}cards/`, signal),
    );
    for (const card of cards) ensureIdentity(id, card.board_id);
    return cards;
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
  updateVisibility: async (id: number, isPublic: boolean): Promise<{ is_public: boolean }> => {
    const body = updateBoardVisibilitySchema.parse({ is_public: isPublic });
    const send = (path: string) => apiRequest(path, { method: 'PATCH', auth: 'protected', body });

    let raw: unknown;
    try {
      raw = await send(`${boardPath(id)}visibility/`);
    } catch (error) {
      // Visibility may 404/405 on older deploys; board update also accepts is_public.
      // Proxy hang-ups surface as network errors — retry once on the update endpoint.
      const retryable =
        error instanceof ApiError &&
        (error.kind === 'network' ||
          error.kind === 'timeout' ||
          error.status === 404 ||
          error.status === 405);
      if (!retryable) throw error;
      raw = await send(`${boardPath(id)}update/`);
    }

    const board = boardSchema.safeParse(raw);
    if (board.success) return { is_public: board.data.is_public ?? isPublic };
    if (raw && typeof raw === 'object' && 'is_public' in raw) {
      const flag = (raw as { is_public: unknown }).is_public;
      if (typeof flag === 'boolean') return { is_public: flag };
    }
    return { is_public: isPublic };
  },
  updateCoverImage: async (id: number, coverImageId: number | null) => {
    const raw = await apiRequest(`${boardPath(id)}update/`, {
      method: 'PATCH',
      auth: 'protected',
      body: updateBoardCoverSchema.parse({ cover_image_id: coverImageId }),
    });
    const parsed = boardSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },
  uploadBackground: async (id: number, file: File) => {
    const uploadFile = normalizeBoardBackgroundFile(file);
    const send = async () => {
      const body = new FormData();
      body.append('image', uploadFile, uploadFile.name);
      return apiRequest(`${boardPath(id)}background/`, {
        method: 'PUT',
        auth: 'protected',
        body,
        timeoutMs: 120_000,
      });
    };
    try {
      return parseResponse(boardSchema, await send());
    } catch (error) {
      // Dev proxy TLS hang-ups are common on large multipart PUTs; retry once with a fresh body.
      if (!(error instanceof ApiError) || (error.kind !== 'network' && error.kind !== 'timeout')) {
        throw error;
      }
      return parseResponse(boardSchema, await send());
    }
  },
  deleteBackground: async (id: number) => {
    await apiRequest(`${boardPath(id)}background/`, {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  /** Authenticated binary fetch; CSS cannot send the bearer token itself. */
  backgroundBlob: async (id: number, signal?: AbortSignal): Promise<Blob> => {
    const path = `${boardPath(id)}background/`;
    const token = getAccessToken();
    if (!token) throw new ApiError('Please log in to continue.', 401);
    const revision = getSession().revision;
    const response = await fetch(`${getApiBaseUrl()}${path}`, {
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: '*/*', Authorization: `Bearer ${token}` },
      ...(signal ? { signal } : {}),
    });
    if (getSession().revision !== revision) throw new DOMException('Session changed', 'AbortError');
    if (!response.ok) {
      const raw = await response.text();
      let body: ApiErrorBody | null = null;
      try {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          body = parsed as ApiErrorBody;
        }
      } catch {
        // Keep the status-based message when the API returns a non-JSON error body.
      }
      throw new ApiError(
        messageFromApiBody(body, `Request failed (${response.status}).`),
        response.status,
        'http',
        body,
      );
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
    if (contentType === 'application/json' || contentType?.endsWith('+json')) {
      throw new ApiError(
        'The server returned an invalid file response.',
        response.status,
        'invalid-response',
      );
    }
    return response.blob();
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
