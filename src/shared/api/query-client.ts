import { MutationCache, QueryCache, QueryClient, type Query } from '@tanstack/react-query';
import { knownOperation, reportFailure } from '../monitoring/report';
import { ApiError } from './http';
import { getSession, subscribeSession } from './session';

export function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) =>
        reportFailure(error, 'query', knownOperation(query.meta?.operation)),
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) =>
        reportFailure(error, 'mutation', knownOperation(mutation.meta?.operation)),
    }),
    defaultOptions: {
      queries: {
        staleTime: 30000,
        retry: (count, error) =>
          count < 1 &&
          error instanceof ApiError &&
          (error.status >= 500 || error.kind === 'network'),
      },
      mutations: { retry: false },
    },
  });
}
/** Clear private data when the session expires or the account changes. */
export function bindPrivateCache(client: QueryClient) {
  let revision = getSession().revision;
  return subscribeSession(() => {
    const currentRevision = getSession().revision;
    if (currentRevision === revision) return;
    revision = currentRevision;
    const predicate = (query: Query) =>
      query.meta?.private === true || query.queryKey[0] === 'private';
    void client.cancelQueries({ predicate });
    client.removeQueries({ predicate });
    client.getMutationCache().clear();
  });
}
