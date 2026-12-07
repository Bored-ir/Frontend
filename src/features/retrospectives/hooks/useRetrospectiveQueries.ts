import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../../shared/api/http';
import { useApiSession } from '../../../shared/api/session';
import { useScopedWrite } from '../../../shared/api/use-scoped-write';
import { retrospectiveApi as api } from '../api/retrospective-api';
import type { Retro, RetroEntry, RetroList, RetroSettings } from '../api/retrospective-schemas';

export function retroPermissions(retro: Retro, isAdmin: boolean, accountId: number | null) {
  const open = retro.is_visible && retro.is_editable;
  const manages = accountId !== null && retro.list_manager_ids.includes(accountId);
  const canReorder = open && (isAdmin || manages);
  return {
    canManageLists: isAdmin || (open && manages),
    canComment: open,
    canDeleteEntry: (list: RetroList, entry: RetroEntry) =>
      entry.can_delete && !entry.is_initial && list.entries.length > 1,
    canReorder,
    reorderable: (entry: RetroEntry) =>
      canReorder && (isAdmin || (entry.status === 'accepted' && entry.is_visible)),
    canReact: (entry: RetroEntry) =>
      entry.status === 'accepted' && (isAdmin || (open && entry.is_visible)),
  };
}

type Context = {
  board: number;
  sprint: number | undefined;
  isAdmin: boolean;
  accountId: number | null;
  refreshPermissions: () => void;
};
type ListInput = Parameters<typeof api.createList>[1];
type EntryInput = Parameters<typeof api.createEntry>[1];
type ReviewInput = Parameters<typeof api.review>[1];

function changeList(retro: Retro, id: number, change: (list: RetroList) => RetroList) {
  return { ...retro, lists: retro.lists.map((list) => (list.id === id ? change(list) : list)) };
}
function changeEntry(retro: Retro, entry: RetroEntry, change: (entry: RetroEntry) => RetroEntry) {
  return changeList(retro, entry.retrospective_list, (list) => ({
    ...list,
    entries: list.entries.map((item) => (item.id === entry.id ? change(item) : item)),
  }));
}

export function useRetrospectiveQueries({
  board,
  sprint,
  accountId,
  isAdmin,
  refreshPermissions,
}: Context) {
  const session = useApiSession();
  const client = useQueryClient();
  const collectionKey = ['retrospectives', session.scope, board, 'collection'] as const;
  const enabled = sprint !== undefined && !session.authenticationRequired;
  const collection = useQuery({
    queryKey: collectionKey,
    queryFn: ({ signal }) => api.collection(board, signal),
    enabled,
    meta: { private: true },
  });
  const discovered = collection.data?.find((retro) => retro.sprint_number === sprint);
  const id = discovered?.id;
  const detailKey = ['retrospectives', session.scope, board, 'detail', sprint, id] as const;
  const detail = useQuery({
    queryKey: detailKey,
    queryFn: async ({ signal }) => {
      if (sprint === undefined || id === undefined) return null;
      return api.detail(board, sprint, id, signal);
    },
    enabled: enabled && id !== undefined,
    meta: { private: true },
  });
  const readError = collection.error ?? detail.error;
  const denied = readError instanceof ApiError && [401, 403, 404].includes(readError.status);
  const retro = denied ? null : detail.data;
  const permissions = retro ? retroPermissions(retro, isAdmin, accountId) : null;
  const writer = useScopedWrite(['retrospectives', board, sprint]);

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: collectionKey }),
      client.invalidateQueries({ queryKey: detailKey }),
    ]);
  }

  function write<T>(
    request: () => Promise<T>,
    reconcile: (result: T) => void,
    refreshOnInvalid = false,
  ) {
    return writer.run(
      request,
      async (result, scope) => {
        if (scope.active()) {
          await Promise.all([
            client.cancelQueries({ queryKey: collectionKey }),
            client.cancelQueries({ queryKey: detailKey }),
          ]);
          if (scope.active()) reconcile(result);
        }
        if (scope.sameSession()) await refresh();
      },
      async (error, scope) => {
        if (error instanceof ApiError && error.status === 403 && scope.active())
          refreshPermissions();
        if (
          error instanceof ApiError &&
          ([403, 404].includes(error.status) || (refreshOnInvalid && error.status === 400))
        )
          await refresh();
      },
    );
  }

  function replaceRetro(previousId: number | undefined, next: Retro | null) {
    if (next) {
      client.setQueryData(
        ['retrospectives', session.scope, board, 'detail', next.sprint_number, next.id],
        next,
      );
    }
    if (!next || next.sprint_number !== sprint) client.setQueryData(detailKey, null);
    client.setQueryData<Retro[]>(collectionKey, (previous) => [
      ...(previous ?? []).filter((item) => item.id !== previousId && item.id !== next?.id),
      ...(next ? [next] : []),
    ]);
  }

  function modify<T>(request: () => Promise<T>, update: (retro: Retro, result: T) => Retro) {
    return write(request, (result) => {
      const current = client.getQueryData<Retro | null>(detailKey);
      if (current) replaceRetro(current.id, update(current, result));
    });
  }

  const actions = {
    create: (settings: RetroSettings) =>
      isAdmin && sprint !== undefined && !discovered
        ? write(
            () => api.create(board, { ...settings, sprint_number: sprint }),
            (next) => replaceRetro(undefined, next),
            true,
          )
        : Promise.resolve(false),
    update: (settings: RetroSettings, onMoved: (number: number) => void) =>
      isAdmin && retro
        ? write(
            () => api.update(retro, settings),
            (next) => {
              replaceRetro(retro.id, next);
              if (next.sprint_number !== sprint) onMoved(next.sprint_number);
            },
          )
        : Promise.resolve(false),
    remove: () =>
      isAdmin && retro
        ? write(
            () => api.delete(retro.id),
            () => replaceRetro(retro.id, null),
          )
        : Promise.resolve(false),
    addList: (input: ListInput) =>
      retro && permissions?.canManageLists
        ? modify(
            () => api.createList(retro.id, input),
            (current, list) => ({ ...current, lists: [...current.lists, list] }),
          )
        : Promise.resolve(false),
    renameList: (list: RetroList, name: string) =>
      retro && permissions?.canManageLists
        ? modify(
            () => api.renameList(retro.id, list.id, name),
            (current, next) => changeList(current, list.id, () => next),
          )
        : Promise.resolve(false),
    removeList: (list: RetroList) =>
      retro && permissions?.canManageLists
        ? modify(
            () => api.deleteList(retro.id, list.id),
            (current) => ({
              ...current,
              lists: current.lists.filter((item) => item.id !== list.id),
            }),
          )
        : Promise.resolve(false),
    addEntry: (list: RetroList, input: EntryInput) =>
      permissions?.canComment
        ? modify(
            () => api.createEntry(list.id, input),
            (current, entry) =>
              changeList(current, list.id, (lane) => ({
                ...lane,
                entries: [...lane.entries, entry],
              })),
          )
        : Promise.resolve(false),
    review: (entry: RetroEntry, body: ReviewInput) =>
      isAdmin && retro
        ? modify(
            () => api.review(entry, body),
            (current, next) => changeEntry(current, entry, () => next),
          )
        : Promise.resolve(false),
    removeEntry(entry: RetroEntry) {
      const list = retro?.lists.find((item) => item.id === entry.retrospective_list);
      const currentEntry = list?.entries.find((item) => item.id === entry.id);
      if (!list || !currentEntry || !permissions?.canDeleteEntry(list, currentEntry))
        return Promise.resolve(false);
      return modify(
        () => api.deleteEntry(entry.id),
        (current) =>
          changeList(current, list.id, (lane) => ({
            ...lane,
            entries: lane.entries.filter((item) => item.id !== entry.id),
          })),
      );
    },
    moveEntry(
      list: RetroList,
      entryId: number,
      destination: { step: -1 | 1 } | { targetId: number },
    ) {
      const eligible = orderedEntries(list).filter((item) => permissions?.reorderable(item));
      const from = eligible.findIndex((item) => item.id === entryId);
      const to =
        'step' in destination
          ? from + destination.step
          : eligible.findIndex((item) => item.id === destination.targetId);
      if (from < 0 || from === to || to < 0 || to >= eligible.length) return Promise.resolve(false);
      const ids = eligible.map((item) => item.id);
      ids.splice(to, 0, ...ids.splice(from, 1));
      return modify(
        () => api.reorder(list.id, ids),
        (current, entries) =>
          changeList(current, list.id, (lane) => {
            const reordered = new Set(ids);
            return {
              ...lane,
              entries: [...entries, ...lane.entries.filter((item) => !reordered.has(item.id))],
            };
          }),
      );
    },
    react: (entry: RetroEntry, reaction: NonNullable<RetroEntry['my_reaction']>) =>
      permissions?.canReact(entry)
        ? modify(
            () => api.react(entry, reaction),
            (current, selected) =>
              changeEntry(current, entry, (item) => ({
                ...item,
                my_reaction: selected,
                // The acknowledgment has no counts. The canonical detail refresh supplies both totals.
              })),
          )
        : Promise.resolve(false),
  };

  return { collection, detail, discovered, retro, permissions, writer, actions, refresh };
}

export function orderedEntries(list: RetroList) {
  return [...list.entries].sort((a, b) => a.position - b.position);
}
export type RetroController = ReturnType<typeof useRetrospectiveQueries>;
