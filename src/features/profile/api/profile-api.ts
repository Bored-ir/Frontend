import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '../../../shared/api/http';
import { privateKey, useSession } from '../../../shared/api/session';
const profileSchema = z.object({
  display_name: z.string(),
  user_display_name: z.string(),
  user_phone_number: z.string(),
  member_since: z.iso.datetime({ offset: true }),
  avatar: z.url().nullable(),
  bio: z.string(),
  skills: z.string(),
  resume: z.url().nullable(),
});
export function useProfile() {
  const session = useSession();
  return useQuery({
    queryKey: [...privateKey(session.revision), 'profile'],
    queryFn: async ({ signal }) => {
      const result = profileSchema.safeParse(
        await apiRequest('/api/accounts/profile/', { auth: 'protected', signal }),
      );
      if (!result.success) throw new Error('The profile response does not match the API contract.');
      return result.data;
    },
    enabled: session.status === 'authenticated',
  });
}
