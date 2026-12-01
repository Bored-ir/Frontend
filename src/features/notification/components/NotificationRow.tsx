import type { MouseEvent, ReactNode } from 'react';
import { navigate } from '../../../shared/hooks/usePathname';
import { Button } from '../../../shared/ui/primitives/Button';
import {
  BellIcon,
  BoardIcon,
  ChecklistIcon,
  CommentIcon,
  InfoIcon,
  UsersIcon,
} from '../../../shared/ui/primitives/icons';
import { tr, type Language } from '../../../shared/config/locale';
import { destination, notificationTypeLabel, relativeTime } from '../lib/notification-utils';
import type { Notification } from '../types/notification-types';

function icon(type: Notification['notification_type']): ReactNode {
  if (type === 'board_invitation') return <UsersIcon className="size-5" />;
  if (
    type === 'invitation_accepted' ||
    type === 'invitation_rejected' ||
    type === 'member_role_changed'
  )
    return <BoardIcon className="size-5" />;
  if (type === 'card_assigned') return <ChecklistIcon className="size-5" />;
  if (type === 'card_comment') return <CommentIcon className="size-5" />;
  return type === 'general' ? <BellIcon className="size-5" /> : <InfoIcon className="size-5" />;
}
export function NotificationRow({
  item,
  language,
  compact,
  onRead,
  onInvitation,
}: {
  item: Notification;
  language: Language;
  compact?: boolean;
  onRead: (item: Notification) => void;
  onInvitation: (item: Notification, action: 'accept' | 'reject') => void;
}) {
  const href = destination(item);
  function open() {
    onRead(item);
    if (href) navigate(href);
  }
  function stop(event: MouseEvent) {
    event.stopPropagation();
  }
  const invitation = item.notification_type === 'board_invitation' && item.invitation_id !== null;
  return (
    <article
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      className={`group flex gap-3 border-b border-border px-3 py-3 last:border-b-0 ${item.read_at === null ? 'bg-primary-soft/40' : ''}`}
    >
      <button
        type="button"
        onClick={open}
        dir={language === 'fa' ? 'rtl' : 'ltr'}
        className={`flex min-w-0 flex-1 gap-3 rounded-control focus-visible:outline-none focus-visible:shadow-focus ${language === 'fa' ? 'text-right' : 'text-left'}`}
      >
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-primary-foreground">
          {icon(item.notification_type)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-2">
            <span
              className={`min-w-0 flex-1 text-sm ${item.read_at === null ? 'font-semibold' : 'font-medium'}`}
              dir="auto"
            >
              {notificationTypeLabel(item.notification_type, language)}
            </span>
            {item.read_at === null && (
              <span
                className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                aria-label={tr(language, 'Unread', 'خوانده‌نشده')}
              />
            )}
          </span>
          <span
            className={`mt-0.5 block text-xs text-text-muted ${compact ? 'line-clamp-2' : ''}`}
            dir="auto"
          >
            {item.message}
          </span>
          {(item.board_name || item.card_title) && (
            <span className="mt-1 block text-xs text-text-muted" dir="auto">
              {item.board_name ?? item.card_title}
            </span>
          )}
          <span className="mt-1 block text-[11px] text-text-muted" dir="auto">
            {relativeTime(item.created_at, language)}
          </span>
        </span>
      </button>
      {invitation && (
        <span className="flex shrink-0 items-end gap-1" onClick={stop}>
          <Button size="sm" variant="success" onClick={() => onInvitation(item, 'accept')}>
            {tr(language, 'Accept', 'پذیرش')}
          </Button>
          <Button size="sm" variant="danger" onClick={() => onInvitation(item, 'reject')}>
            {tr(language, 'Reject', 'رد')}
          </Button>
        </span>
      )}
    </article>
  );
}
