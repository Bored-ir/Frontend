import { apiRequest } from '../../../shared/api/http';
import { integerId } from '../../boards/api/board-schemas';
import {
  boardRoleSchema,
  importedCardPatchSchema,
  importedCardSchema,
  importedCardsSchema,
  importResultSchema,
  parseResponse,
  transferResultSchema,
  type ImportedCardPatch,
} from './csv-to-card-schemas';

const boardPath = (id: number) => `/api/boards/${integerId.parse(id)}/`;
const stagingPath = (id: number) => `/api/boards/imported-cards/${integerId.parse(id)}/`;

export const csvToCardApi = {
  role: async (boardId: number, signal?: AbortSignal) => {
    const result = parseResponse(
      boardRoleSchema,
      await apiRequest(`${boardPath(boardId)}my-role/`, {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    );
    if (result.board_id !== boardId)
      throw new Error('The server returned a different board identity.');
    return result;
  },
  template: async (locale: 'en' | 'fa') =>
    apiRequest<{ blob: Blob; contentDisposition: string | null }>('/api/boards/import/template/', {
      auth: 'protected',
      response: 'download',
      query: { lang: locale },
    }),
  list: async (boardId: number, signal?: AbortSignal) =>
    parseResponse(
      importedCardsSchema,
      await apiRequest(`${boardPath(boardId)}imported-cards/`, {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    ),
  upload: async (boardId: number, file: File) => {
    const body = new FormData();
    body.append('file', file, file.name);
    return parseResponse(
      importResultSchema,
      await apiRequest(`${boardPath(boardId)}imported-cards/import/`, {
        method: 'POST',
        auth: 'protected',
        body,
        timeoutMs: 120_000,
      }),
    );
  },
  patch: async (id: number, changes: ImportedCardPatch) =>
    parseResponse(
      importedCardSchema,
      await apiRequest(stagingPath(id), {
        method: 'PATCH',
        auth: 'protected',
        body: importedCardPatchSchema.parse(changes),
      }),
    ),
  remove: async (id: number) => {
    await apiRequest(stagingPath(id), { method: 'DELETE', auth: 'protected' });
  },
  transfer: async (boardId: number, importedCardIds: number[], boardListId: number) =>
    parseResponse(
      transferResultSchema,
      await apiRequest(`${boardPath(boardId)}imported-cards/transfer/`, {
        method: 'POST',
        auth: 'protected',
        body: { imported_card_ids: importedCardIds, board_list_id: boardListId },
      }),
    ),
};
