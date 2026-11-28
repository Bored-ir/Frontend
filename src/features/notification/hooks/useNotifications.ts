import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { privateKey, useSession } from '../../../shared/api/session';
import { notificationApi } from '../api/notification-api';
import { unreadCount } from '../lib/notification-utils';
import type { Notification } from '../types/notification-types';

export const notificationKey = (revision: number) =>
  [...privateKey(revision), 'notifications'] as const;
export function useNotifications(unreadOnly = false) {
  const session = useSession();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: notificationKey(session.revision),
    queryFn: ({ signal }) => notificationApi.list(undefined, signal),
    enabled: session.status === 'authenticated',
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    meta: { private: true },
  });
  const { refetch } = query;
  useEffect(() => {
    if (session.status !== 'authenticated') return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refetch();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refetch, session.status]);
  const refresh = () => refetch();
  const markRead = useMutation({
    mutationFn: notificationApi.markRead,
    onSuccess: (_value, id) => {
      client.setQueryData(notificationKey(session.revision), (items: Notification[] | undefined) =>
        items?.map((item) =>
          item.id === id && item.read_at === null
            ? { ...item, read_at: new Date().toISOString() }
            : item,
        ),
      );
      void refetch();
    },
  });
  const invitation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'accept' | 'reject' }) =>
      action === 'accept'
        ? notificationApi.acceptInvitation(id)
        : notificationApi.rejectInvitation(id),
    onSuccess: async (_value, variables) => {
      const items = query.data ?? [];
      const item = items.find(
        (entry) => entry.invitation_id === variables.id && entry.read_at === null,
      );
      if (item) await notificationApi.markRead(item.id);
      await refetch();
    },
  });
  const notifications = unreadOnly
    ? (query.data ?? []).filter((item) => item.read_at === null)
    : (query.data ?? []);
  return {
    ...query,
    notifications,
    unread: unreadCount(query.data ?? []),
    refresh,
    markRead,
    invitation,
  };
}
