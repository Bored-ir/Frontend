import { z } from 'zod/mini';
import { apiRequest, type HttpRequestOptions } from '../../../shared/api/http';
import { invalidResponse, validateResponse } from '../../../shared/api/validate-response';
import * as schema from './retrospective-schemas';

const boardPath = (board: number) => `boards/${board}/`;
const retroPath = (retro: number) => `${retro}/`;
const listPath = (retro: number, list: number) => `${retro}/lists/${list}/`;
const entryPath = (entry: number) => `entries/${entry}/`;

function request(path: string, options: HttpRequestOptions = {}) {
  return apiRequest(`/api/retrospectives/${path}`, { ...options, auth: 'protected' });
}

async function remove(path: string) {
  validateResponse(z.undefined(), await request(path, { method: 'DELETE' }));
}

function checkRetro(retro: schema.Retro, board: number, sprint: number, id = retro.id) {
  if (retro.board !== board || retro.sprint_number !== sprint || retro.id !== id) invalidResponse();
  return retro;
}

export const retrospectiveApi = {
  async collection(board: number, signal: AbortSignal) {
    const retros = validateResponse(
      z.array(schema.retrospectiveSchema),
      await request(boardPath(board), { signal }),
    );
    if (
      retros.some((retro) => retro.board !== board) ||
      new Set(retros.map((retro) => retro.sprint_number)).size !== retros.length
    )
      invalidResponse();
    return retros;
  },
  async detail(board: number, sprint: number, id: number, signal: AbortSignal) {
    return checkRetro(
      validateResponse(schema.retrospectiveSchema, await request(retroPath(id), { signal })),
      board,
      sprint,
      id,
    );
  },
  async create(board: number, input: z.input<typeof schema.createRetro>) {
    const body = schema.createRetro.parse(input);
    return checkRetro(
      validateResponse(
        schema.retrospectiveSchema,
        await request(boardPath(board), { method: 'POST', body }),
      ),
      board,
      body.sprint_number,
    );
  },
  async update(retro: schema.Retro, input: schema.RetroSettings) {
    const body = schema.settingsPatch.parse(input);
    const result = validateResponse(
      schema.retrospectiveSchema,
      await request(retroPath(retro.id), { method: 'PATCH', body }),
    );
    return checkRetro(result, retro.board, body.sprint_number ?? retro.sprint_number, retro.id);
  },
  delete: (id: number) => remove(retroPath(id)),
  async createList(retro: number, input: z.input<typeof schema.createList>) {
    const body = schema.createList.parse(input);
    const list = validateResponse(
      schema.listSchema,
      await request(`${retro}/lists/`, { method: 'POST', body }),
    );
    if (
      list.retrospective !== retro ||
      list.entries.filter((entry) => entry.is_initial).length !== 1
    )
      invalidResponse();
    return list;
  },
  async renameList(retro: number, id: number, name: string) {
    const body = schema.renameList.parse({ name });
    const list = validateResponse(
      schema.listSchema,
      await request(listPath(retro, id), { method: 'PATCH', body }),
    );
    if (list.retrospective !== retro || list.id !== id) invalidResponse();
    return list;
  },
  deleteList: (retro: number, id: number) => remove(listPath(retro, id)),
  async createEntry(list: number, input: z.input<typeof schema.createEntry>) {
    const body = schema.createEntry.parse(input);
    const entry = validateResponse(
      schema.entrySchema,
      await request(`lists/${list}/entries/`, { method: 'POST', body }),
    );
    if (entry.retrospective_list !== list) invalidResponse();
    return entry;
  },
  async review(entry: schema.RetroEntry, input: z.input<typeof schema.reviewEntry>) {
    const body = schema.reviewEntry.parse(input);
    const result = validateResponse(
      schema.entrySchema,
      await request(`${entryPath(entry.id)}review/`, { method: 'POST', body }),
    );
    if (result.id !== entry.id || result.retrospective_list !== entry.retrospective_list)
      invalidResponse();
    return result;
  },
  deleteEntry: (id: number) => remove(entryPath(id)),
  async reorder(list: number, ids: number[]) {
    const body = schema.reorderEntries.parse({ entry_ids: ids });
    const entries = validateResponse(
      z.array(schema.entrySchema),
      await request(`lists/${list}/entries/reorder/`, { method: 'POST', body }),
    );
    const expected = new Set(ids);
    if (
      entries.length !== ids.length ||
      entries.some((entry) => entry.retrospective_list !== list || !expected.delete(entry.id))
    )
      invalidResponse();
    return entries;
  },
  async react(entry: schema.RetroEntry, reaction: NonNullable<schema.RetroEntry['my_reaction']>) {
    const path = `${entryPath(entry.id)}reaction/`;
    if (entry.my_reaction === reaction) {
      await remove(path);
      return null;
    }
    const body = schema.setReaction.parse({ reaction });
    const result = validateResponse(
      schema.reactionAck,
      await request(path, { method: 'POST', body }),
    );
    if (result.entry_id !== entry.id) invalidResponse();
    return result.reaction;
  },
};
