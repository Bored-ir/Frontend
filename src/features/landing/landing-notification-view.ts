import type {
  InvitationAction,
  InvitationOutcome,
  Notification,
} from '../notification/types/notification-types';

export type LandingNotificationViewData = {
  notifications: Notification[];
  unread: number;
  isLoading: boolean;
  isError: boolean;
  refresh: () => unknown;
  markRead: (item: Notification) => void;
  updateInvitation: (item: Notification, action: InvitationAction) => void;
  invitationState: (item: Notification) => {
    invitationPending: boolean;
    invitationOutcome?: InvitationOutcome | undefined;
  };
};
