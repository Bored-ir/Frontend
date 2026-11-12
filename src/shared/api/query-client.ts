import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './http';
import { subscribeSession } from './session';

export function createQueryClient() {
  return new QueryClient({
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
/** Clear all private observers on 401 and explicit login/logout/account changes. */
export function bindPrivateCache(client: QueryClient) {
  return subscribeSession(() => {
    void client.cancelQueries({ predicate: (query) => query.meta?.private === true });
    client.removeQueries({ predicate: (query) => query.meta?.private === true });
    client.getMutationCache().clear();
  });
}
