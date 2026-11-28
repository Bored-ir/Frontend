import { describe, expect, it } from 'vitest';
import {
  filterNotifications,
  groupLabel,
  notificationTypeLabel,
  sortNotifications,
  unreadCount,
} from './notification-utils';
import type { Notification } from '../types/notification-types';

const item = (overrides: Partial<Notification> = {}): Notification => ({
  id: 1,
  notification_type: 'general',
  title: 'Title',
  message: 'Message',
  board_id: null,
  board_name: null,
  invitation_id: null,
  card_id: null,
  card_title: null,
  actor_id: null,
  actor_name: null,
  created_at: '2026-11-27T10:00:00Z',
  read_at: null,
  ...overrides,
});

describe('notification utilities', () => {
  it('derives unread count and category filters', () => {
    const items = [
      item({ id: 1, notification_type: 'board_invitation' }),
      item({ id: 2, notification_type: 'card_comment', read_at: '2026-11-27T10:00:00Z' }),
      item({ id: 3, notification_type: 'member_role_changed' }),
    ];
    expect(unreadCount(items)).toBe(2);
    expect(filterNotifications(items, 'invitations')).toHaveLength(1);
    expect(filterNotifications(items, 'cards')).toHaveLength(1);
    expect(filterNotifications(items, 'board-updates')).toHaveLength(1);
    expect(filterNotifications(items, 'unread')).toHaveLength(2);
  });
  it('sorts newest first and groups today/yesterday/earlier', () => {
    const items = [
      item({ id: 1, created_at: '2026-11-25T10:00:00Z' }),
      item({ id: 2, created_at: '2026-11-27T10:00:00Z' }),
    ];
    expect(sortNotifications(items).map((entry) => entry.id)).toEqual([2, 1]);
    const now = new Date('2026-11-27T12:00:00Z');
    expect(groupLabel('2026-11-27T10:00:00Z', now)).toBe('Today');
    expect(groupLabel('2026-11-26T10:00:00Z', now)).toBe('Yesterday');
    expect(groupLabel('2026-11-25T10:00:00Z', now)).toBe('Earlier');
  });
  it('localizes notification type labels', () => {
    expect(notificationTypeLabel('board_invitation', 'en')).toBe('Board Invitation');
    expect(notificationTypeLabel('card_reminder', 'fa')).toBe('یادآوری کارت');
  });
});
