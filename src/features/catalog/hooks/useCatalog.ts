import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { privateKey, useSession } from '../../../shared/api/session';
import { catalogApi } from '../api/catalog-api';
import type { CreateBoardPayload, CreateWorkspacePayload } from '../api/catalog-schemas';

export function useWorkspaces(search = '', sort: 'recent' | 'most_board' = 'recent') {
  const session = useSession();
  return useQuery({
    queryKey: [...privateKey(session.revision), 'workspaces', search, sort],
    queryFn: ({ signal }) => catalogApi.workspaces(search, sort, signal),
    enabled: session.status === 'authenticated',
  });
}
export function useDashboard(search = '', access: 'all' | 'manageable' = 'all') {
  const session = useSession();
  return useQuery({
    queryKey: [...privateKey(session.revision), 'dashboard', search, access],
    queryFn: ({ signal }) => catalogApi.dashboard(search, access, signal),
    enabled: session.status === 'authenticated',
  });
}
export function useWorkspace(id: number) {
  const session = useSession();
  return useQuery({
    queryKey: [...privateKey(session.revision), 'workspace', id],
    queryFn: ({ signal }) => catalogApi.workspace(id, signal),
  });
}
export function useWorkspaceBoards(id: number) {
  const session = useSession();
  return useQuery({
    queryKey: [...privateKey(session.revision), 'workspace', id, 'boards'],
    queryFn: ({ signal }) => catalogApi.workspaceBoards(id, signal),
  });
}
export function useCreateWorkspace() {
  const session = useSession();
  const client = useQueryClient();
  const scope = privateKey(session.revision);
  return useMutation({
    mutationFn: (input: CreateWorkspacePayload) => catalogApi.createWorkspace(input),
    retry: false,
    onSuccess: async () => {
      // An initial read can still resolve with the list from before creation.
      await client.cancelQueries({ queryKey: [...scope, 'workspaces'] });
      await client.invalidateQueries({ queryKey: scope });
    },
  });
}
export function useCreateBoard() {
  const session = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBoardPayload) => catalogApi.createBoard(input),
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey: privateKey(session.revision) }),
  });
}
