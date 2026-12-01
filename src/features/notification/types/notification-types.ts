export const notificationTypes = [
  'board_invitation',
  'invitation_accepted',
  'invitation_rejected',
  'member_role_changed',
  'card_assigned',
  'card_comment',
  'card_reminder',
  'general',
] as const;

export type NotificationType = (typeof notificationTypes)[number];

export type Notification = {
  id: number;
  notification_type: NotificationType;
  title: string;
  message: string;
  board_id: number | null;
  board_name: string | null;
  invitation_id: number | null;
  card_id: number | null;
  card_title: string | null;
  actor_id: number | null;
  actor_name: string | null;
  created_at: string;
  read_at: string | null;
};

export type InvitationAction = 'accept' | 'reject';
export type InvitationOutcome = 'accepted' | 'rejected' | 'expired' | 'unavailable';
