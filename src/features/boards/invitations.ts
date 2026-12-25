import type { QueryClient } from '@tanstack/react-query';
import { getSessionSnapshot, privateKey } from '../../shared/api/session';
import { boardKeys } from './hooks/useBoardQueries';

export function refreshBoardMembership(
  client: QueryClient,
  revision: number,
  boardId: number | null,
) {
  const scope = getSessionSnapshot();
  return Promise.all([
    ...(boardId === null
      ? []
      : [client.invalidateQueries({ queryKey: boardKeys.detail(scope, boardId) })]),
    client.invalidateQueries({ queryKey: ['workspaces', scope] }),
    client.invalidateQueries({ queryKey: boardKeys.all(scope), exact: true }),
    client.invalidateQueries({ queryKey: [...privateKey(revision), 'dashboard'] }),
    client.invalidateQueries({ queryKey: [...privateKey(revision), 'workspaces'] }),
    client.invalidateQueries({ queryKey: [...privateKey(revision), 'workspace'] }),
  ]);
}
