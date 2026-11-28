import { z } from 'zod/mini';
import { apiRequest } from '../../../shared/api/http';
import {
  notificationTypes,
  type Notification,
  type NotificationType,
} from '../types/notification-types';

const id = z.int().check(z.positive());
const notificationSchema = z.object({
  id,
  notification_type: z.enum(notificationTypes),
  title: z.string(),
  message: z.string(),
  board_id: z.nullable(id),
  board_name: z.nullable(z.string()),
  invitation_id: z.nullable(id),
  card_id: z.nullable(id),
  card_title: z.nullable(z.string()),
  actor_id: z.nullable(id),
  actor_name: z.nullable(z.string()),
  created_at: z.iso.datetime({ offset: true }),
  read_at: z.nullable(z.iso.datetime({ offset: true })),
});

function parse<T>(schema: z.ZodMiniType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error('The notifications API returned an unexpected response.');
  return result.data;
}
const request = (path: string, options: Parameters<typeof apiRequest>[1] = {}) =>
  apiRequest(path, { auth: 'protected', ...options });

export const notificationApi = {
  list: async (type?: NotificationType, signal?: AbortSignal) =>
    parse(
      z.array(notificationSchema),
      await request('/api/boards/notifications/', {
        ...(type ? { query: { type } } : {}),
        ...(signal ? { signal } : {}),
      }),
    ),
  markRead: async (notificationId: number) => {
    await request(`/api/boards/notifications/${id.parse(notificationId)}/read/`, {
      method: 'POST',
    });
  },
  acceptInvitation: async (invitationId: number) => {
    await request(`/api/boards/invitations/${id.parse(invitationId)}/accept/`, { method: 'POST' });
  },
  rejectInvitation: async (invitationId: number) => {
    await request(`/api/boards/invitations/${id.parse(invitationId)}/reject/`, { method: 'POST' });
  },
};

export type { Notification };
