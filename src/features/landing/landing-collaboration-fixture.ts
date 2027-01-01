import type { BoardMemberDto } from '../boards/api/board-schemas';
import type { TimelineEntry } from '../activity-logs/activity-presentation';
import type { Notification } from '../notification/types/notification-types';

export const landingBoardId = 1;
export const landingBoardName = 'Sprint 9 Board';
export const landingWorkspaceName = 'Acme Core Engine';

const joinedAt = '2026-10-01T09:00:00Z';

export const landingBoardMembers: BoardMemberDto[] = [
  {
    member_id: 1,
    display_name: 'Aria Chen',
    avatar: null,
    avatar_color: '#7DD3FC',
    avatar_text_color: '#000000',
    bio: '',
    skills: '',
    role: 'owner',
    role_display: 'Owner',
    joined_at: joinedAt,
  },
  {
    member_id: 2,
    display_name: 'Sarah Kim',
    avatar: null,
    avatar_color: '#FCA5A5',
    avatar_text_color: '#000000',
    bio: '',
    skills: '',
    role: 'admin',
    role_display: 'Admin',
    joined_at: joinedAt,
  },
  {
    member_id: 3,
    display_name: 'James Wilson',
    avatar: null,
    avatar_color: '#86EFAC',
    avatar_text_color: '#000000',
    bio: '',
    skills: '',
    role: 'observer',
    role_display: 'Member',
    joined_at: joinedAt,
  },
  {
    member_id: 4,
    display_name: 'Lina Patel',
    avatar: null,
    avatar_color: '#FDE68A',
    avatar_text_color: '#000000',
    bio: '',
    skills: '',
    role: 'observer',
    role_display: 'Member',
    joined_at: joinedAt,
  },
];

function notification(
  partial: Omit<
    Notification,
    | 'board_id'
    | 'board_name'
    | 'invitation_id'
    | 'card_id'
    | 'card_title'
    | 'actor_id'
    | 'actor_name'
    | 'read_at'
  > &
    Partial<Notification>,
): Notification {
  return {
    board_id: landingBoardId,
    board_name: landingBoardName,
    invitation_id: null,
    card_id: null,
    card_title: null,
    actor_id: null,
    actor_name: null,
    read_at: null,
    ...partial,
  };
}

export const landingIncomingNotification: Notification = notification({
  id: 40,
  notification_type: 'card_comment',
  title: 'New comment',
  message: 'Sarah Kim commented on Design onboarding flow.',
  card_id: 104,
  card_title: 'Design onboarding flow',
  actor_id: 2,
  actor_name: 'Sarah Kim',
  created_at: '2026-11-25T11:05:00Z',
});

export const landingNotifications: Notification[] = [
  notification({
    id: 31,
    notification_type: 'board_invitation',
    title: 'Invitation to Sprint 9 Board',
    message: 'Aria Chen invited you to join Sprint 9 Board.',
    invitation_id: 12,
    actor_id: 1,
    actor_name: 'Aria Chen',
    created_at: '2026-11-25T10:40:00Z',
  }),
  notification({
    id: 32,
    notification_type: 'card_assigned',
    title: 'Card assigned',
    message: 'James Wilson assigned you Implement real-time updates.',
    card_id: 101,
    card_title: 'Implement real-time updates',
    actor_id: 3,
    actor_name: 'James Wilson',
    created_at: '2026-11-25T10:10:00Z',
  }),
  notification({
    id: 33,
    notification_type: 'member_role_changed',
    title: 'Role changed',
    message: 'Sarah Kim is now an admin on Sprint 9 Board.',
    actor_id: 1,
    actor_name: 'Aria Chen',
    created_at: '2026-11-25T09:20:00Z',
    read_at: '2026-11-25T09:25:00Z',
  }),
  notification({
    id: 34,
    notification_type: 'card_reminder',
    title: 'Card reminder',
    message: 'Set up CI pipeline is due today.',
    card_id: 99,
    card_title: 'Set up CI pipeline',
    created_at: '2026-11-24T16:00:00Z',
    read_at: '2026-11-24T16:10:00Z',
  }),
];

export const landingActivityEntries: TimelineEntry[] = [
  {
    id: 8,
    actor: 'Lina Patel',
    action: 'card.updated.assignee',
    description: "Changed assignee of card 'Implement real-time updates' from '' to 'Lina Patel'.",
    field: 'assignee',
    oldValue: '',
    newValue: 'Lina Patel',
    createdAt: '2026-11-25T10:50:00Z',
  },
  {
    id: 7,
    actor: 'James Wilson',
    action: 'card.moved',
    description: "Moved card 'Design onboarding flow' from 'To Do' to 'In Progress'.",
    field: 'board_list',
    oldValue: 'To Do',
    newValue: 'In Progress',
    createdAt: '2026-11-25T10:20:00Z',
  },
  {
    id: 6,
    actor: 'Sarah Kim',
    action: 'card.updated.priority',
    description: "Changed priority of card 'Permissions matrix' from 'Medium' to 'High'.",
    field: 'priority',
    oldValue: 'Medium',
    newValue: 'High',
    createdAt: '2026-11-25T09:45:00Z',
  },
  {
    id: 5,
    actor: 'Aria Chen',
    action: 'card.created',
    description: "Created card 'Write integration tests'.",
    createdAt: '2026-11-25T09:10:00Z',
  },
  {
    id: 4,
    actor: 'Lina Patel',
    action: 'card.updated.description',
    description:
      "Changed description of card 'Set up CI pipeline' from 'Draft' to 'Add the release checklist'.",
    field: 'description',
    oldValue: 'Draft',
    newValue: 'Add the release checklist',
    createdAt: '2026-11-24T15:30:00Z',
  },
  {
    id: 3,
    actor: 'Aria Chen',
    action: 'list.created',
    description: 'Created the Review list.',
    createdAt: '2026-11-24T08:30:00Z',
  },
];
