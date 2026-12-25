import { afterEach, expect, test, vi } from 'vitest';
import {
  clearSession,
  establishSession,
  getSession,
  getSessionSnapshot,
  privateKey,
} from '../../../shared/api/session';
import { createQueryClient } from '../../../shared/api/query-client';
import { refreshBoardMembership } from '../invitations';
import { acceptInviteLink } from './invite-links';

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
});

test('rejects malformed paths before sending and unsafe board IDs before routing', async () => {
  establishSession('test');
  const fetch = vi.fn(async () => Response.json({ detail: 'Invitation accepted.', board_id: 0 }));
  vi.stubGlobal('fetch', fetch);
  const signal = new AbortController().signal;
  await expect(acceptInviteLink('/invite/../bad', signal)).rejects.toMatchObject({ status: 404 });
  expect(fetch).not.toHaveBeenCalled();
  await expect(acceptInviteLink('/invite/' + 'a'.repeat(43), signal)).rejects.toMatchObject({
    kind: 'invalid-response',
  });
});

test('joining invalidates board and workspace views without discarding other cached data', async () => {
  establishSession('test');
  const client = createQueryClient();
  const scope = getSessionSnapshot();
  const { revision } = getSession();
  const keys = [
    ['boards', scope],
    ['boards', scope, 42, 'members'],
    ['boards', scope, 42, 'metadata'],
    ['workspaces', scope, 3],
    [...privateKey(revision), 'dashboard'],
    [...privateKey(revision), 'workspace', 3, 'boards'],
    [...privateKey(revision), 'workspaces'],
  ];
  const other = ['boards', scope, 9, 'metadata'];
  for (const key of [...keys, other]) client.setQueryData(key, 'saved');
  await refreshBoardMembership(client, revision, 42);
  for (const key of keys) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  expect(client.getQueryState(other)?.isInvalidated).toBe(false);
  expect(client.getQueryData(other)).toBe('saved');
  client.clear();
});
