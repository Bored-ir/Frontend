import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { refreshBoardMembership } from '../../boards/invitations';
import { ApiError } from '../../../shared/api/http';
import { getSession, privateKey, useSession } from '../../../shared/api/session';
import { tr, type Language } from '../../../shared/config/locale';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import { notificationApi } from '../api/notification-api';
import { unreadCount } from '../lib/notification-utils';
import type {
  InvitationAction,
  InvitationOutcome,
  Notification,
} from '../types/notification-types';

export const notificationKey = (revision: number) =>
  [...privateKey(revision), 'notifications'] as const;

type NotificationData = {
  items: Notification[];
  invitationOutcomes: Partial<Record<number, InvitationOutcome>>;
};

type InvitationUpdate = { item: Notification; invitationId: number; action: InvitationAction };

function invitationIdOf(variables: unknown) {
  return variables &&
    typeof variables === 'object' &&
    'invitationId' in variables &&
    typeof variables.invitationId === 'number'
    ? variables.invitationId
    : undefined;
}

export function useNotifications(language: Language, unreadOnly = false) {
  const session = useSession();
  const client = useQueryClient();
  const toast = useToast();
  const key = notificationKey(session.revision);
  const listFilter = { queryKey: key, exact: true };
  const readKey = [...key, 'read'];
  const invitationKey = [...key, 'invitation'];
  const currentData = () => client.getQueryData<NotificationData>(key);
  const isCurrentSession = () => getSession().revision === session.revision;
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }): Promise<NotificationData> => {
      const items = await notificationApi.list(undefined, signal);
      // The API has no invitation status field. Keep outcomes if a refreshed row still has its ID.
      return { items, invitationOutcomes: currentData()?.invitationOutcomes ?? {} };
    },
    enabled: session.status === 'authenticated',
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: 'always',
    // Keep resolved rows consistent across navigation. The private cache clears on session change.
    gcTime: Infinity,
    meta: { private: true },
  });
  const refresh = () => query.refetch({ cancelRefetch: false });
  const invalidate = () => client.invalidateQueries(listFilter);
  const read = useMutation({
    mutationKey: readKey,
    mutationFn: notificationApi.markRead,
    onSuccess: async (_value, id) => {
      await client.cancelQueries(listFilter);
      if (!isCurrentSession()) return;
      client.setQueryData<NotificationData>(
        key,
        (data) =>
          data && {
            ...data,
            items: data.items.map((item) =>
              item.id === id && item.read_at === null
                ? { ...item, read_at: new Date().toISOString() }
                : item,
            ),
          },
      );
    },
  });

  async function markRead(item: Notification, refreshAfter = true) {
    const entry = currentData()?.items.find(({ id }) => id === item.id);
    if (
      !isCurrentSession() ||
      entry?.read_at !== null ||
      client.isMutating({
        mutationKey: readKey,
        predicate: ({ state }) => state.variables === item.id,
      })
    )
      return;
    try {
      await read.mutateAsync(item.id);
      if (refreshAfter && isCurrentSession()) await invalidate();
    } catch {
      if (isCurrentSession()) {
        toast.push({
          title: tr(
            language,
            'Unable to mark notification as read',
            'علامت‌گذاری اعلان به‌عنوان خوانده‌شده ممکن نبود',
          ),
          tone: 'error',
        });
      }
    }
  }

  async function recordOutcome(invitationId: number, outcome: InvitationOutcome) {
    // A list request that began before the response could overwrite the outcome.
    await client.cancelQueries(listFilter);
    if (!isCurrentSession()) return false;
    client.setQueryData<NotificationData>(
      key,
      (data) =>
        data && {
          ...data,
          invitationOutcomes: { ...data.invitationOutcomes, [invitationId]: outcome },
        },
    );
    return true;
  }

  const invitation = useMutation({
    mutationKey: invitationKey,
    mutationFn: ({ invitationId, action }: InvitationUpdate) =>
      action === 'accept'
        ? notificationApi.acceptInvitation(invitationId)
        : notificationApi.rejectInvitation(invitationId),
    onSuccess: async (_value, { item, invitationId, action }) => {
      if (!isCurrentSession()) return;
      const accepted = action === 'accept';
      if (!(await recordOutcome(invitationId, accepted ? 'accepted' : 'rejected'))) return;
      toast.push({
        title: accepted
          ? tr(language, 'Invitation accepted', 'دعوت‌نامه پذیرفته شد')
          : tr(language, 'Invitation rejected', 'دعوت‌نامه رد شد'),
        tone: 'success',
      });
      await Promise.all([
        accepted && refreshBoardMembership(client, session.revision, item.board_id),
        markRead(item, false).then(() => {
          if (isCurrentSession()) return invalidate();
        }),
      ]);
    },
    onError: async (error, { invitationId }) => {
      if (!isCurrentSession()) return;
      const status = error instanceof ApiError ? error.status : undefined;
      const stale = status === 404 || status === 410;
      if (
        stale &&
        !(await recordOutcome(invitationId, status === 410 ? 'expired' : 'unavailable'))
      ) {
        return;
      }
      const title =
        status === 410
          ? tr(language, 'This invitation has expired.', 'مهلت این دعوت‌نامه تمام شده است.')
          : status === 404
            ? tr(
                language,
                'This invitation is no longer pending.',
                'این دعوت‌نامه دیگر در انتظار پاسخ نیست.',
              )
            : tr(
                language,
                'Could not update the invitation. Please try again.',
                'به‌روزرسانی دعوت‌نامه ممکن نبود. دوباره تلاش کنید.',
              );
      toast.push({ title, tone: 'error' });
      if (stale) await invalidate();
    },
  });
  const pendingInvitationIds = useMutationState({
    filters: { mutationKey: invitationKey, status: 'pending' },
    select: ({ state }) => invitationIdOf(state.variables),
  });
  function updateInvitation(item: Notification, action: InvitationAction) {
    const invitationId = item.invitation_id;
    if (
      !isCurrentSession() ||
      item.notification_type !== 'board_invitation' ||
      invitationId === null ||
      currentData()?.invitationOutcomes[invitationId] ||
      client.isMutating({
        mutationKey: invitationKey,
        predicate: ({ state }) => invitationIdOf(state.variables) === invitationId,
      })
    )
      return;
    invitation.mutate({ item, invitationId, action });
  }

  const items = query.data?.items ?? [];
  return {
    ...query,
    notifications: unreadOnly ? items.filter(({ read_at }) => read_at === null) : items,
    unread: unreadCount(items),
    invitationState: ({ invitation_id }: Notification) => ({
      invitationPending: invitation_id !== null && pendingInvitationIds.includes(invitation_id),
      invitationOutcome:
        invitation_id === null ? undefined : query.data?.invitationOutcomes[invitation_id],
    }),
    refresh,
    markRead: (item: Notification) => void markRead(item),
    updateInvitation,
  };
}
