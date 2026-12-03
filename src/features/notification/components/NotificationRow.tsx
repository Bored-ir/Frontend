import type { ReactNode } from 'react';
import { navigate } from '../../../shared/hooks/usePathname';
import { Button } from '../../../shared/ui/primitives/Button';
import { CheckIcon, XIcon } from '../../../shared/ui/primitives/icons';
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
import type {
  InvitationAction,
  InvitationOutcome,
  Notification,
} from '../types/notification-types';
import './notification-row.css';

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
const outcomeLabels: Record<InvitationOutcome, [string, string]> = {
  accepted: ['Accepted', 'پذیرفته شد'],
  rejected: ['Rejected', 'رد شد'],
  expired: ['Expired', 'منقضی شد'],
  unavailable: ['No longer pending', 'در انتظار پاسخ نیست'],
};

function invitationMessage(item: Notification, language: Language) {
  if (!item.actor_name || !item.board_name) return item.message;
  return language === 'fa' ? (
    <span dir="rtl">
      <bdi>{item.actor_name}</bdi> شما را به برد <bdi>{item.board_name}</bdi> دعوت کرد.
    </span>
  ) : (
    <span dir="ltr">
      <bdi>{item.actor_name}</bdi> invited you to join <bdi>{item.board_name}</bdi>.
    </span>
  );
}

export function NotificationRow({
  item,
  language,
  compact,
  onRead,
  onInvitation,
  invitationPending = false,
  invitationOutcome,
}: {
  item: Notification;
  language: Language;
  compact?: boolean;
  onRead: (item: Notification) => void;
  onInvitation: (item: Notification, action: InvitationAction) => void;
  invitationPending?: boolean;
  invitationOutcome?: InvitationOutcome | undefined;
}) {
  const isInvitation = item.notification_type === 'board_invitation';
  const hasInvitationId = isInvitation && item.invitation_id !== null;
  const href = !hasInvitationId || invitationOutcome === 'accepted' ? destination(item) : null;
  const showsNames = isInvitation && item.actor_name && item.board_name;
  function open() {
    onRead(item);
    if (href) navigate(href);
  }
  return (
    <article
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      className={`group flex gap-3 border-b border-border px-3 py-3 last:border-b-0 ${hasInvitationId ? 'flex-col sm:flex-row' : ''} ${item.read_at === null ? 'bg-primary-soft/40' : ''}`}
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
              {(isInvitation && item.title) ||
                notificationTypeLabel(item.notification_type, language)}
            </span>
            {item.read_at === null && (
              <span
                className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                aria-label={tr(language, 'Unread', 'خوانده‌نشده')}
              />
            )}
          </span>
          <span
            className={`mt-0.5 block text-xs text-text-muted ${isInvitation ? '[overflow-wrap:anywhere]' : ''} ${compact ? 'line-clamp-2' : ''}`}
            dir="auto"
          >
            {isInvitation ? invitationMessage(item, language) : item.message}
          </span>
          {!showsNames && (item.board_name || item.card_title) && (
            <span className="mt-1 block text-xs text-text-muted" dir="auto">
              {item.board_name ?? item.card_title}
            </span>
          )}
          <span className="mt-1 block text-[11px] text-text-muted" dir="auto">
            {relativeTime(item.created_at, language)}
          </span>
        </span>
      </button>
      {hasInvitationId && (
        <div className="notification-invitation-actions ps-11 sm:shrink-0 sm:ps-0">
          {invitationOutcome ? (
            <span role="status" className="text-xs text-text-muted">
              {tr(language, ...outcomeLabels[invitationOutcome])}
            </span>
          ) : (
            <>
              <Button
                size="sm"
                variant="success"
                className="notification-invitation-action"
                aria-label={tr(language, 'Accept invitation', 'پذیرش دعوت')}
                title={tr(language, 'Accept invitation', 'پذیرش دعوت')}
                disabled={invitationPending}
                onClick={() => onInvitation(item, 'accept')}
              >
                <CheckIcon className="notification-invitation-action__icon size-3.5" />
              </Button>
              <Button
                size="sm"
                variant="danger"
                className="notification-invitation-action"
                aria-label={tr(language, 'Reject invitation', 'رد دعوت')}
                title={tr(language, 'Reject invitation', 'رد دعوت')}
                disabled={invitationPending}
                onClick={() => onInvitation(item, 'reject')}
              >
                <XIcon className="notification-invitation-action__icon size-3.5" />
              </Button>
            </>
          )}
        </div>
      )}
    </article>
  );
}
