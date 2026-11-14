import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { privateKey, useSession } from '../../../shared/api/session';
import { createRequestLimiter } from '../../../shared/lib/request-limiter';
import { catalogApi, type BoardSummary } from '../api/catalog-api';
import type { BoardStatus } from '../api/catalog-schemas';
export function summarizeProgress(statuses: Array<BoardStatus | undefined>, expectedCount: number) {
  if (statuses.length !== expectedCount || statuses.some((status) => !status)) return null;
  const total = statuses.reduce(
    (sum, status) => sum + (status?.board_progress.total_cards ?? 0),
    0,
  );
  const completed = statuses.reduce(
    (sum, status) => sum + (status?.board_progress.completed_cards ?? 0),
    0,
  );
  return { total, completed, completion: total === 0 ? null : (completed / total) * 100 };
}
export function useWorkspaceMetrics(workspaceId: number, boards: BoardSummary[]) {
  const session = useSession();
  const [limit] = useState(() => createRequestLimiter(4));
  const statuses = useQueries({
    queries: boards.map((board) => ({
      queryKey: [
        ...privateKey(session.revision),
        'workspace',
        workspaceId,
        'board',
        board.id,
        'status',
      ],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        limit(() => catalogApi.status(board.id, signal), signal),
    })),
  });
  const activity = useQueries({
    queries: boards.map((board) => ({
      queryKey: [
        ...privateKey(session.revision),
        'workspace',
        workspaceId,
        'board',
        board.id,
        'activities',
        5,
        0,
      ],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        limit(() => catalogApi.activities(board.id, signal), signal),
    })),
  });
  const summary = statuses.some((query) => query.isError || query.isPending)
    ? null
    : summarizeProgress(
        statuses.map((query) => query.data),
        boards.length,
      );
  const recentActivity = activity
    .flatMap((query) => (query.isError ? [] : (query.data ?? [])))
    .sort(
      (a, b) =>
        Date.parse(b.created_at) - Date.parse(a.created_at) ||
        b.board_id - a.board_id ||
        b.id - a.id,
    )
    .slice(0, 15);
  return { statuses, activity, summary, recentActivity };
}
