import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '../../../shared/api/http';
import { privateKey, useSession } from '../../../shared/api/session';
const timestamp = z.iso.datetime({ offset: true });
const recentEntity = z.object({
  id: z.number().int().positive().safe(),
  name: z.string(),
  description: z.string(),
  icon_id: z.number().int(),
  visited_at: timestamp,
});
export const recentsSchema = z.object({
  recent_workspaces: z.array(recentEntity.extend({ created_at: timestamp })),
  recent_boards: z.array(
    recentEntity.extend({
      workspace_id: z.number().int().positive().safe(),
      is_archived: z.boolean(),
      updated_at: timestamp,
    }),
  ),
});
export function useRecents() {
  const session = useSession();
  return useQuery({
    queryKey: [...privateKey(session.revision), 'recents'],
    queryFn: async ({ signal }) => {
      const result = recentsSchema.safeParse(
        await apiRequest('/api/boards/recent/', { signal, auth: 'protected' }),
      );
      if (!result.success)
        throw new Error('The recent items response does not match the API contract.');
      return result.data;
    },
  });
}
