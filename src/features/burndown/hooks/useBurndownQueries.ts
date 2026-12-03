import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../../shared/api/http';
import { useApiSession } from '../../../shared/api/session';
import { useScopedWrite } from '../../../shared/api/use-scoped-write';
import { burndownApi as api } from '../api/burndown-api';
import {
  burndownFilters,
  type Burndown,
  type BurndownAccess,
  type BurndownFilters,
  type ReportInput,
} from '../api/burndown-schemas';

const privateQuery = { private: true };
const baseFilters: BurndownFilters = {};

export function useBurndownQueries(
  board: number,
  sprint: number | undefined,
  accountId: number | null,
  isAdmin: boolean,
  filters: BurndownFilters,
  refreshPermissions: () => void,
) {
  const session = useApiSession();
  const client = useQueryClient();
  const scopeKey = ['burndown', session.scope, board, sprint] as const;
  const hasFilters = Object.keys(filters).length > 0;
  const enabled = sprint !== undefined && !session.authenticationRequired;
  function load(filter: BurndownFilters, signal: AbortSignal) {
    if (sprint === undefined) throw new Error('Select a sprint.');
    return api.get(board, sprint, filter, signal);
  }

  const base = useQuery({
    queryKey: [...scopeKey, 'base'],
    queryFn: ({ signal }) => load(baseFilters, signal),
    enabled,
    meta: privateQuery,
  });
  const filtered = useQuery({
    queryKey: [...scopeKey, 'filtered', filters],
    queryFn: ({ signal }) => load(filters, signal),
    enabled: enabled && hasFilters && base.isSuccess,
    meta: privateQuery,
  });

  const ownMemberId = base.data?.members.find((member) => member.id === accountId)?.id;
  const writer = useScopedWrite(['burndown', board, sprint]);

  async function refresh() {
    await client.invalidateQueries({ queryKey: scopeKey });
  }
  function write<T>(operation: () => Promise<T>, reconcile: (result: T) => void) {
    return writer.run(
      operation,
      async (result, scope) => {
        if (scope.active()) {
          await client.cancelQueries({ queryKey: scopeKey });
          if (scope.active()) reconcile(result);
        }
        if (scope.sameSession()) await refresh();
      },
      async (error, scope) => {
        if (error instanceof ApiError && error.status === 403 && scope.active())
          refreshPermissions();
        if (error instanceof ApiError && [403, 404].includes(error.status)) await refresh();
      },
    );
  }

  function save(input: ReportInput) {
    const data = base.data;
    if (
      sprint === undefined ||
      ownMemberId === undefined ||
      !base.isSuccess ||
      !data?.can_edit ||
      input.report_date < data.sprint.start_date ||
      input.report_date > data.sprint.end_date
    )
      return Promise.resolve(false);
    return write(
      () => api.report(board, sprint, ownMemberId, input),
      (report) => {
        const patch = (data: Burndown, filters: BurndownFilters) => {
          if (
            (filters.member_id !== undefined && filters.member_id !== report.member_id) ||
            (filters.date_from && report.report_date < filters.date_from) ||
            (filters.date_to && report.report_date > filters.date_to)
          )
            return data;
          return {
            ...data,
            entries: [
              ...data.entries.filter(
                (entry) =>
                  entry.member_id !== report.member_id || entry.report_date !== report.report_date,
              ),
              report,
            ],
          };
        };
        for (const { queryKey } of client.getQueryCache().findAll({ queryKey: scopeKey })) {
          const knownFilters = burndownFilters.safeParse(
            queryKey[4] === 'filtered' ? queryKey[5] : baseFilters,
          );
          if (!knownFilters.success) continue;
          client.setQueryData<Burndown>(queryKey, (data) =>
            data ? patch(data, knownFilters.data) : data,
          );
        }
      },
    );
  }

  function access(access: BurndownAccess) {
    if (sprint === undefined || !isAdmin || base.data?.access_state === access || !base.isSuccess)
      return Promise.resolve(false);
    return write(
      () => api.access(board, sprint, access),
      (result) => {
        client.setQueriesData<Burndown>({ queryKey: scopeKey }, (data) =>
          data ? { ...data, access_state: result.access_state } : data,
        );
      },
    );
  }

  return { base, log: hasFilters ? filtered : base, ownMemberId, writer, save, access, refresh };
}
