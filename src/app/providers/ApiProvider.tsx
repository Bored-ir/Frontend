import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { subscribeSession } from '../../shared/api/session';

export function ApiProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: false,
            refetchOnWindowFocus: false,
            networkMode: 'always',
          },
          mutations: { retry: false, networkMode: 'always' },
        },
      }),
  );
  useEffect(() => subscribeSession(() => client.clear()), [client]);
import { QueryClientProvider } from '@tanstack/react-query';
import { bindPrivateCache, createQueryClient } from '../../shared/api/query-client';

export function ApiProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  useEffect(() => bindPrivateCache(client), [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
