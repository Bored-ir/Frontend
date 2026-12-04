import type { Language } from '../../../shared/config/locale';
import type { Notification, NotificationType } from '../types/notification-types';

export type NotificationCategory = 'all' | 'unread' | 'invitations' | 'cards' | 'board-updates';
const typeLabels: Record<NotificationType, [string, string]> = {
  board_invitation: [
    'Board Invitation',
    '\u062f\u0639\u0648\u062a\u200c\u0646\u0627\u0645\u0647\u200c\u06cc \u0628\u0648\u0631\u062f',
  ],
  invitation_accepted: [
    'Invitation Accepted',
    '\u067e\u0630\u06cc\u0631\u0634 \u062f\u0639\u0648\u062a\u200c\u0646\u0627\u0645\u0647',
  ],
  invitation_rejected: [
    'Invitation Rejected',
    '\u0631\u062f \u062f\u0639\u0648\u062a\u200c\u0646\u0627\u0645\u0647',
  ],
  member_role_changed: [
    'Role Changed',
    '\u062a\u063a\u06cc\u06cc\u0631 \u0646\u0642\u0634 \u06a9\u0627\u0631\u0628\u0631',
  ],
  card_assigned: ['Card Assigned', '\u062a\u062e\u0635\u06cc\u0635 \u06a9\u0627\u0631\u062a'],
  card_comment: ['New Comment', '\u0646\u0638\u0631 \u062c\u062f\u06cc\u062f'],
  card_reminder: [
    'Card Reminder',
    '\u06cc\u0627\u062f\u0622\u0648\u0631\u06cc \u06a9\u0627\u0631\u062a',
  ],
  general: [
    'General Notification',
    '\u0627\u0639\u0644\u0627\u0646 \u0639\u0645\u0648\u0645\u06cc',
  ],
};
export function notificationTypeLabel(type: NotificationType, language: Language) {
  return typeLabels[type][language === 'fa' ? 1 : 0];
}
export const categoryTypes: Record<
  Exclude<NotificationCategory, 'all' | 'unread'>,
  NotificationType[]
> = {
  invitations: ['board_invitation', 'invitation_accepted', 'invitation_rejected'],
  cards: ['card_assigned', 'card_comment', 'card_reminder'],
  'board-updates': ['member_role_changed'],
};
export function unreadCount(items: Notification[]) {
  return items.filter((item) => item.read_at === null).length;
}
export function filterNotifications(items: Notification[], category: NotificationCategory) {
  if (category === 'all') return items;
  if (category === 'unread') return items.filter((item) => item.read_at === null);
  return items.filter((item) => categoryTypes[category].includes(item.notification_type));
}
export function sortNotifications(items: Notification[]) {
  return [...items].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id,
  );
}
export function groupLabel(value: string, now = new Date(), language: Language = 'en') {
  const date = new Date(value);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((start.getTime() - day.getTime()) / 86400000);
  if (diff === 0) return language === 'fa' ? 'امروز' : 'Today';
  if (diff === 1) return language === 'fa' ? 'دیروز' : 'Yesterday';
  return language === 'fa' ? 'قدیمی‌تر' : 'Earlier';
}
export function relativeTime(value: string, language: Language) {
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 60000));
  if (minutes < 60)
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24)
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-hours, 'hour');
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
    -Math.floor(hours / 24),
    'day',
  );
}
export function destination(item: Notification) {
  return item.board_id &&
    [
      'board_invitation',
      'invitation_accepted',
      'invitation_rejected',
      'member_role_changed',
    ].includes(item.notification_type)
    ? `/boards/${item.board_id}`
    : item.board_id &&
        item.card_id &&
        ['card_assigned', 'card_comment', 'card_reminder'].includes(item.notification_type)
      ? `/boards/${item.board_id}`
      : null;
}
