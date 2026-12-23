import { useQuery } from '@tanstack/react-query';
import { useApiSession } from '../../../shared/api/session';
import { csvToCardApi } from '../api/csv-to-card-api';

export const csvToCardKeys = {
  role: (scope: string, boardId: number) => ['csv-to-card', scope, boardId, 'role'] as const,
  staging: (scope: string, boardId: number) => ['csv-to-card', scope, boardId, 'staging'] as const,
};

export function useCsvBoardRole(boardId: number, enabled = true) {
  const session = useApiSession();
  return useQuery({
    queryKey: csvToCardKeys.role(session.scope, boardId),
    queryFn: ({ signal }) => csvToCardApi.role(boardId, signal),
    enabled: enabled && boardId > 0 && !session.authenticationRequired,
    meta: { private: true },
  });
}

export function useImportedCards(boardId: number, enabled: boolean) {
  const session = useApiSession();
  return useQuery({
    queryKey: csvToCardKeys.staging(session.scope, boardId),
    queryFn: ({ signal }) => csvToCardApi.list(boardId, signal),
    enabled: enabled && boardId > 0 && !session.authenticationRequired,
    meta: { private: true },
  });
}
