import { useCallback, useMemo, useState } from 'react';

import { unreadCount } from '../../notification/lib/notification-utils';
import type {
  InvitationAction,
  InvitationOutcome,
  Notification,
} from '../../notification/types/notification-types';
import type { LandingNotificationViewData } from '../landing-notification-view';
import {
  landingIncomingNotification,
  landingNotifications,
} from '../landing-collaboration-fixture';

function withIncoming(includeIncoming: boolean) {
  return includeIncoming
    ? [landingIncomingNotification, ...landingNotifications]
    : landingNotifications;
}

export function useLandingNotifications(includeIncoming: boolean, autoReadId: number | null) {
  const [readIds, setReadIds] = useState<number[]>([]);
  const [outcomes, setOutcomes] = useState<Partial<Record<number, InvitationOutcome>>>({});

  const items = useMemo(() => {
    const source = withIncoming(includeIncoming);
    return source.map((item) => {
      const marked = readIds.includes(item.id) || item.id === autoReadId;
      if (!marked || item.read_at !== null) return item;
      return { ...item, read_at: '2026-11-25T11:10:00Z' };
    });
  }, [autoReadId, includeIncoming, readIds]);

  const markRead = useCallback((item: Notification) => {
    setReadIds((current) => (current.includes(item.id) ? current : [...current, item.id]));
  }, []);

  const updateInvitation = useCallback((item: Notification, action: InvitationAction) => {
    const invitationId = item.invitation_id;
    if (item.notification_type !== 'board_invitation' || invitationId === null) return;
    setOutcomes((current) =>
      current[invitationId]
        ? current
        : { ...current, [invitationId]: action === 'accept' ? 'accepted' : 'rejected' },
    );
    setReadIds((current) => (current.includes(item.id) ? current : [...current, item.id]));
  }, []);

  const data = useMemo<LandingNotificationViewData>(() => {
    const invitationState = (item: Notification) => ({
      invitationPending: false,
      ...(item.invitation_id === null
        ? {}
        : outcomes[item.invitation_id]
          ? { invitationOutcome: outcomes[item.invitation_id] }
          : {}),
    });

    return {
      notifications: items,
      unread: unreadCount(items),
      isLoading: false,
      isError: false,
      refresh: () => undefined,
      markRead,
      updateInvitation,
      invitationState,
    };
  }, [items, markRead, outcomes, updateInvitation]);

  const popoverData = useMemo<LandingNotificationViewData>(
    () => ({
      ...data,
      notifications: data.notifications.filter((item) => {
        if (item.read_at === null) return true;
        return (
          item.notification_type === 'board_invitation' &&
          item.invitation_id !== null &&
          outcomes[item.invitation_id] !== undefined
        );
      }),
    }),
    [data, outcomes],
  );

  return { data, popoverData };
}
