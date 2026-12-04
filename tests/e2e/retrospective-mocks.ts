import { expect, type Page } from '@playwright/test';
import * as schema from '../../src/features/retrospectives/api/retrospective-schemas';
import { instant } from '../fixtures/catalog';

const prefix = '/api/retrospectives/';
const members = new Map([
  [1, 'Board owner'],
  [700, 'Unassigned member'],
  [701, 'Another roster member'],
  [702, 'Taylor'],
]);

type StoredEntry = schema.RetroEntry & {
  author: number;
  votes: Record<number, 'like' | 'dislike'>;
};
type StoredList = Omit<schema.RetroList, 'entries'> & { entries: StoredEntry[] };
type StoredRetro = Omit<schema.Retro, 'lists'> & { lists: StoredList[] };

export function entryFixture(
  id: number,
  list: number,
  content: string,
  overrides: Partial<StoredEntry> = {},
): StoredEntry {
  return {
    id,
    retrospective_list: list,
    content,
    author: 1,
    votes: {},
    created_by: 1,
    can_delete: false,
    is_anonymous: false,
    is_visible: true,
    is_initial: false,
    status: 'accepted',
    position: 0,
    created_at: instant,
    published_at: instant,
    published_by: { id: 1, display_name: 'Board owner' },
    reactions: { like: 0, dislike: 0 },
    reaction_users: { like: [], dislike: [] },
    my_reaction: null,
    ...overrides,
  };
}

export function retroFixture(sprint = 8): StoredRetro {
  const id = 100 + sprint;
  const list = id * 10;
  return {
    id,
    board: 21,
    sprint_number: sprint,
    sprint_date: '2026-11-25',
    title: 'Server retrospective',
    summary: 'What we learned',
    is_visible: true,
    is_editable: true,
    created_by: 1,
    list_manager_ids: [],
    created_at: instant,
    updated_at: instant,
    lists: [
      {
        id: list,
        retrospective: id,
        name: 'What went well',
        description: '',
        position: 0,
        is_archived: false,
        created_at: instant,
        entries: [
          entryFixture(list + 1, list, 'Server comment', {
            is_initial: true,
            votes: { 700: 'like' },
          }),
          entryFixture(list + 2, list, 'Private pending comment', {
            author: 702,
            created_by: 702,
            is_visible: false,
            status: 'pending',
            position: 1,
            published_at: null,
            published_by: null,
          }),
          entryFixture(list + 3, list, 'Second accepted comment', { position: 2 }),
        ],
      },
    ],
  };
}

export async function installRetroMocks(
  page: Page,
  catalog: { access: string },
  retros: StoredRetro[],
  account = 1,
) {
  const state = {
    requests: [] as string[],
    writes: [] as Array<{ request: string; body: unknown }>,
    defaultSprintDates: new Map<number, string>(),
    nextId: 9000,
    failWrite: 0,
    failDetail: 0,
    afterWriteDetailFailure: 0,
    delayDetail: null as Promise<void> | null,
  };
  const admin = account === 1 || account === 701;
  const reviewer = { id: account, display_name: members.get(account) ?? 'Member' };
  const open = (retro: StoredRetro) => retro.is_visible && retro.is_editable;
  const manages = (retro: StoredRetro) => retro.list_manager_ids.includes(account);
  const manageLists = (retro: StoredRetro) => admin || (open(retro) && manages(retro));
  const canViewEntry = (entry: StoredEntry) =>
    admin || entry.author === account || (entry.status === 'accepted' && entry.is_visible);
  function readEntry({ author, votes, ...entry }: StoredEntry) {
    const users = (reaction: 'like' | 'dislike') =>
      Object.entries(votes)
        .filter(([, value]) => value === reaction)
        .map(([id]) => ({
          id: Number(id),
          display_name: members.get(Number(id)) ?? 'Member',
        }));
    const like = users('like');
    const dislike = users('dislike');
    return {
      ...entry,
      created_by: entry.is_anonymous ? null : author,
      can_delete: author === account,
      my_reaction: votes[account] ?? null,
      reactions: { like: like.length, dislike: dislike.length },
      reaction_users: admin ? { like, dislike } : { like: [], dislike: [] },
    };
  }
  const readList = (list: StoredList) => ({
    ...list,
    entries: list.entries.filter(canViewEntry).map(readEntry),
  });
  const readRetro = (retro: StoredRetro) => ({ ...retro, lists: retro.lists.map(readList) });
  function makeEntry(
    list: StoredList,
    content: string,
    is_anonymous = false,
    is_initial = false,
    position = list.entries.length,
  ) {
    const entry = entryFixture(state.nextId++, list.id, content, {
      author: account,
      is_anonymous,
      is_initial,
      position,
      status: admin ? 'accepted' : 'pending',
      is_visible: admin,
      published_at: admin ? instant : null,
      published_by: admin ? reviewer : null,
    });
    list.entries.push(entry);
    return entry;
  }

  await page.route('**/api/retrospectives/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.slice(prefix.length);
    const method = request.method();
    const label = `${method} ${path}`;
    expect(url.search).toBe('');
    expect(request.headers().authorization).toBe(`Bearer ${catalog.access}`);
    state.requests.push(label);
    const respond = (json: unknown, status = 200) => route.fulfill({ json, status });
    const denied = () => respond({ detail: 'Denied' }, 403);
    const absent = () => respond({ detail: 'Unavailable' }, 404);
    const empty = () => route.fulfill({ status: 204 });
    const body: unknown = request.postData() ? request.postDataJSON() : undefined;
    if (method !== 'GET') {
      state.writes.push({ request: label, body });
      if (state.failWrite) {
        const status = state.failWrite;
        state.failWrite = 0;
        return respond({ detail: 'Forced write failure' }, status);
      }
      if (state.afterWriteDetailFailure) state.failDetail = state.afterWriteDetailFailure;
    }
    if (/^boards\/(21|22)\/$/.test(path)) {
      const board = Number(path.split('/')[1]);
      if (method === 'GET')
        return respond(
          retros
            .filter((retro) => retro.board === board && (admin || retro.is_visible))
            .map(readRetro),
        );
      if (method === 'POST') {
        if (!admin) return denied();
        const settings = schema.createRetro.parse(body);
        if (
          retros.some(
            (retro) => retro.board === board && retro.sprint_number === settings.sprint_number,
          )
        )
          return respond({ sprint_number: ['A retrospective already exists.'] }, 400);
        const retro: StoredRetro = {
          ...retroFixture(settings.sprint_number),
          id: state.nextId++,
          board,
          lists: [],
          title: settings.title ?? '',
          summary: settings.summary ?? '',
          is_visible: settings.is_visible ?? false,
          is_editable: settings.is_editable ?? true,
          list_manager_ids: settings.list_manager_ids ?? [],
          sprint_date:
            settings.sprint_date === undefined
              ? (state.defaultSprintDates.get(settings.sprint_number) ?? '2026-11-25')
              : settings.sprint_date,
        };
        retros.push(retro);
        return respond(readRetro(retro), 201);
      }
    }

    const retroMatch = /^(\d+)\/(?:(lists)\/(?:(\d+)\/)?)?$/.exec(path);
    if (retroMatch) {
      const retro = retros.find((item) => item.id === Number(retroMatch[1]));
      if (!retro || (!admin && !retro.is_visible)) return absent();
      if (!retroMatch[2]) {
        if (method === 'GET') {
          if (state.delayDetail) await state.delayDetail;
          if (state.failDetail) return respond({ detail: 'Forced read failure' }, state.failDetail);
          if (!admin && !retro.is_visible) return absent();
          return respond(readRetro(retro));
        }
        if (!admin) return denied();
        if (method === 'PATCH') {
          const settings = schema.settingsPatch.parse(body);
          if (
            settings.sprint_number &&
            retros.some(
              (item) =>
                item.id !== retro.id &&
                item.board === retro.board &&
                item.sprint_number === settings.sprint_number,
            )
          )
            return respond({ sprint_number: ['A retrospective already exists.'] }, 400);
          Object.assign(retro, settings);
          return respond(readRetro(retro));
        }
        if (method === 'DELETE') {
          retros.splice(retros.indexOf(retro), 1);
          return empty();
        }
      }
      if (retroMatch[2]) {
        if (!manageLists(retro)) return denied();
        const list = retro.lists.find((item) => item.id === Number(retroMatch[3]));
        const duplicate = (name: string) =>
          retro.lists.some(
            (item) => item.id !== list?.id && item.name.toLowerCase() === name.toLowerCase(),
          );
        if (method === 'POST' && !retroMatch[3]) {
          const input = schema.createList.parse(body);
          if (duplicate(input.name)) return respond({ name: ['Name already exists.'] }, 400);
          const newList: StoredList = {
            id: state.nextId++,
            retrospective: retro.id,
            name: input.name,
            description: input.description ?? '',
            position: input.position ?? retro.lists.length,
            created_at: instant,
            is_archived: false,
            entries: [],
          };
          makeEntry(newList, input.initial_comment, false, true);
          retro.lists.push(newList);
          return respond(readList(newList), 201);
        }
        if (!list) return absent();
        if (method === 'PATCH') {
          const input = schema.renameList.parse(body);
          if (duplicate(input.name)) return respond({ name: ['Name already exists.'] }, 400);
          list.name = input.name;
          return respond(readList(list));
        }
        if (method === 'DELETE') {
          retro.lists.splice(retro.lists.indexOf(list), 1);
          return empty();
        }
      }
    }

    const listMatch = /^lists\/(\d+)\/entries\/(reorder\/)?$/.exec(path);
    if (listMatch && method === 'POST') {
      const retro = retros.find((item) =>
        item.lists.some((list) => list.id === Number(listMatch[1])),
      );
      const list = retro?.lists.find((item) => item.id === Number(listMatch[1]));
      if (!retro || !list || (!admin && !retro.is_visible)) return absent();
      if (!open(retro)) return denied();
      if (listMatch[2]) {
        if (!admin && !manages(retro)) return denied();
        const { entry_ids } = schema.reorderEntries.parse(body);
        const eligible = list.entries.filter(
          (entry) => admin || (entry.is_visible && entry.status === 'accepted'),
        );
        expect([...entry_ids].sort()).toEqual(eligible.map((entry) => entry.id).sort());
        const reordered = entry_ids.map((id, position) => {
          const entry = eligible.find((item) => item.id === id);
          if (!entry) throw new Error('Unknown reordered entry');
          entry.position = position;
          return entry;
        });
        list.entries = [
          ...reordered,
          ...list.entries.filter((entry) => !entry_ids.includes(entry.id)),
        ];
        list.entries.forEach((entry, position) => {
          entry.position = position;
        });
        return respond(reordered.map(readEntry));
      }
      const input = schema.createEntry.parse(body);
      return respond(
        readEntry(makeEntry(list, input.content, input.is_anonymous, false, input.position)),
        201,
      );
    }

    const entryMatch = /^entries\/(\d+)\/(?:(review|reaction)\/)?$/.exec(path);
    if (entryMatch) {
      const id = Number(entryMatch[1]);
      const retro = retros.find((item) =>
        item.lists.some((list) => list.entries.some((entry) => entry.id === id)),
      );
      const list = retro?.lists.find((item) => item.entries.some((entry) => entry.id === id));
      const entry = list?.entries.find((item) => item.id === id);
      if (!retro || !list || !entry || (!admin && !retro.is_visible)) return absent();
      if (entryMatch[2] === 'review' && method === 'POST') {
        if (!admin) return denied();
        const input = schema.reviewEntry.parse(body);
        if (input.status) {
          entry.status = input.status;
          entry.is_visible = input.status === 'accepted';
          entry.published_by = entry.is_visible ? reviewer : null;
          entry.published_at = entry.is_visible ? instant : null;
        }
        if (input.is_visible !== undefined) entry.is_visible = input.is_visible;
        return respond(readEntry(entry));
      }
      if (entryMatch[2] === 'reaction') {
        if (entry.status !== 'accepted' || (!admin && (!open(retro) || !entry.is_visible)))
          return denied();
        if (method === 'POST') {
          const { reaction } = schema.setReaction.parse(body);
          entry.votes[account] = reaction;
          return respond({ entry_id: id, reaction });
        }
        if (method === 'DELETE') {
          delete entry.votes[account];
          return empty();
        }
      }
      if (!entryMatch[2] && method === 'DELETE') {
        if (entry.author !== account) return denied();
        list.entries.splice(list.entries.indexOf(entry), 1);
        return empty();
      }
    }
    throw new Error(`Unexpected Retrospective request: ${label}`);
  });
  return state;
}
