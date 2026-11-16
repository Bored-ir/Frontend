import { useEffect, useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { bindPrivateCache, createQueryClient } from '../../shared/api/query-client';

export function ApiProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  useEffect(() => bindPrivateCache(client), [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
