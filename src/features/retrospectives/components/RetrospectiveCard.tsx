import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {
  RetrospectiveCard as CardModel,
  RetrospectiveLanguage,
  RetrospectiveReactionUser,
  RetrospectiveRole,
} from '../types/retrospective';
import type { RetrospectiveCopy } from '../lib/translations';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Button, type ButtonProps } from '../../../shared/ui/primitives/Button';
import { CheckIcon, EyeIcon, TrashIcon, XIcon } from '../../../shared/ui/primitives/icons';
import { OverlayPortal } from '../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../shared/ui/overlays/useAnchoredPanel';
import { EyeHiddenIcon, PinIcon, ThumbsDownIcon, ThumbsUpIcon } from './RetrospectiveIcons';

type ReactionUserPopoverProps = {
  trigger: ReactElement<ButtonProps>;
  users: RetrospectiveReactionUser[];
  label: string;
};

function ReactionUserPopover({ trigger, users, label }: ReactionUserPopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverWithin = useRef(false);
  const focusWithin = useRef(false);
  const popoverId = useId();
  const style = useAnchoredPanel(open, rootRef, panelRef, 'start');

  function clearShowTimer() {
    if (showTimer.current) clearTimeout(showTimer.current);
    showTimer.current = null;
  }

  function clearCloseTimer() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function scheduleOpen() {
    clearCloseTimer();
    if (!users.length || open || showTimer.current) return;
    showTimer.current = setTimeout(() => {
      showTimer.current = null;
      setOpen(true);
    }, 3000);
  }

  function scheduleClose() {
    if (hoverWithin.current || focusWithin.current) return;
    clearShowTimer();
    if (!open) return;
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setOpen(false);
    }, 180);
  }

  function schedulePointerClose() {
    if (!focusWithin.current) clearShowTimer();
    if (hoverWithin.current || !open) return;
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setOpen(false);
    }, 180);
  }

  function onTriggerLeave(event: MouseEvent<HTMLSpanElement>) {
    if (event.relatedTarget instanceof Node && panelRef.current?.contains(event.relatedTarget)) {
      return;
    }
    hoverWithin.current = false;
    schedulePointerClose();
  }

  function onTriggerBlur(event: FocusEvent<HTMLSpanElement>) {
    if (event.relatedTarget instanceof Node && panelRef.current?.contains(event.relatedTarget)) {
      return;
    }
    focusWithin.current = false;
    scheduleClose();
  }

  useEffect(
    () => () => {
      if (showTimer.current) clearTimeout(showTimer.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      clearShowTimer();
      clearCloseTimer();
      setOpen(false);
    }
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [open]);

  const renderedTrigger = cloneElement(trigger, {
    'aria-describedby': open ? popoverId : trigger.props['aria-describedby'],
    'aria-expanded': open,
  });

  return (
    <span
      ref={rootRef}
      className="inline-flex"
      onMouseEnter={() => {
        hoverWithin.current = true;
        scheduleOpen();
      }}
      onMouseLeave={onTriggerLeave}
      onFocus={() => {
        focusWithin.current = true;
        scheduleOpen();
      }}
      onBlur={onTriggerBlur}
    >
      {renderedTrigger}
      {open && users.length > 0 && typeof document !== 'undefined' ? (
        <OverlayPortal>
          <div
            ref={panelRef}
            id={popoverId}
            role="tooltip"
            style={style}
            onMouseEnter={() => {
              hoverWithin.current = true;
              clearCloseTimer();
            }}
            onMouseLeave={() => {
              hoverWithin.current = false;
              schedulePointerClose();
            }}
            className="w-52 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-surface p-2.5 text-start shadow-md"
          >
            <p className="mb-1.5 text-xs font-semibold text-text">{label}</p>
            <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-text-muted">
              {users.map((user) => (
                <li key={user.id} className="truncate">
                  <bdi dir="auto">{user.name}</bdi>
                </li>
              ))}
            </ul>
          </div>
        </OverlayPortal>
      ) : null}
    </span>
  );
}

type Props = {
  card: CardModel;
  role: RetrospectiveRole;
  currentUserId: string;
  isOwner: boolean;
  canReact: boolean;
  copy: RetrospectiveCopy;
  language: RetrospectiveLanguage;
  onApproval: (approval: 'accepted' | 'rejected') => void;
  onReaction: (reaction: 'like' | 'dislike') => void;
  onVisibilityChange: (visible: boolean) => void;
  onDelete: () => void;
  server?: {
    canDelete: boolean;
    dateLabel: string;
    statusLabel: string;
    published?: ReactNode;
    reactionsLabel: string;
    ordering?: ReactNode;
    busy: boolean;
  };
};

export function RetrospectiveCard({
  card,
  role,
  currentUserId,
  isOwner,
  canReact,
  copy,
  language,
  onApproval,
  onReaction,
  onVisibilityChange,
  onDelete,
  server,
}: Props) {
  if (!server && (card.approval === 'rejected' || (!isOwner && card.approval !== 'accepted')))
    return null;
  const myReaction = card.reactions[role] ?? null;
  const authorName = card.anonymous ? copy.anonymousFeedback : card.author.name;
  const canDelete =
    server?.canDelete ?? (card.author.id === currentUserId && !card.isListCreatorComment);
  const canChangeVisibility =
    isOwner && (server || !card.isListCreatorComment) && card.approval === 'accepted';
  return (
    <article
      className={`retro-thought-card${card.isListCreatorComment ? ' retro-thought-card--pinned' : canDelete ? ' retro-thought-card--has-delete-action' : ''} space-y-1.5 rounded-card border border-border bg-surface p-2.5 shadow-sm`}
    >
      {card.isListCreatorComment ? (
        <span
          className="retro-thought-card__pin"
          title={copy.listCreatorFirstComment}
          aria-label={copy.listCreatorFirstComment}
        >
          <PinIcon />
        </span>
      ) : null}
      {canDelete ? (
        <button
          type="button"
          className="retro-thought-card__delete"
          aria-label={copy.deleteComment}
          title={copy.deleteComment}
          onClick={onDelete}
          disabled={server?.busy}
        >
          <TrashIcon />
        </button>
      ) : null}
      <header className="flex min-w-0 items-center gap-2">
        <Avatar name={authorName} size="sm" className="retro-thought-card__avatar" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-text wrap-anywhere">
            <bdi>{authorName}</bdi>
          </p>
          <p className="flex min-w-0 items-center gap-1 text-xs text-text-muted">
            <span className="min-w-0 truncate">
              {card.anonymous ? (
                copy.verifiedContributor
              ) : (
                <bdi dir={language === 'fa' ? 'ltr' : undefined}>{card.author.jobTitle}</bdi>
              )}
            </span>
            <span className="shrink-0">{server?.dateLabel ?? copy[card.createdLabel]}</span>
          </p>
        </div>
      </header>
      <p dir="auto" className="whitespace-pre-wrap text-xs leading-[1.55] text-text wrap-anywhere">
        {card.content}
      </p>
      {server && <p className="text-xs text-text-muted">{server.statusLabel}</p>}
      {server?.published}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-1.5">
        <div className="flex gap-1.5">
          {isOwner && !server ? (
            <ReactionUserPopover
              users={card.reactionUsers.like}
              label={copy.likedBy}
              trigger={
                <Button
                  size="sm"
                  className="retro-footer-action retro-reaction-button"
                  variant={myReaction === 'like' ? 'secondary' : 'soft'}
                  disabled={!canReact}
                  aria-label={`${copy.like}: ${card.likes}`}
                  aria-pressed={myReaction === 'like'}
                  onClick={() => onReaction('like')}
                >
                  <ThumbsUpIcon className="size-3" />
                  <span>{card.likes}</span>
                  <span className="sr-only">{copy.like}</span>
                </Button>
              }
            />
          ) : (
            <Button
              size="sm"
              className="retro-footer-action retro-reaction-button"
              variant={myReaction === 'like' ? 'secondary' : 'soft'}
              disabled={!canReact || server?.busy}
              aria-label={`${copy.like}: ${card.likes}`}
              aria-pressed={myReaction === 'like'}
              onClick={() => onReaction('like')}
            >
              <ThumbsUpIcon className="size-3" />
              <span>{card.likes}</span>
              <span className="sr-only">{copy.like}</span>
            </Button>
          )}
          {isOwner && !server ? (
            <ReactionUserPopover
              users={card.reactionUsers.dislike}
              label={copy.dislikedBy}
              trigger={
                <Button
                  size="sm"
                  className="retro-footer-action retro-reaction-button"
                  variant={myReaction === 'dislike' ? 'secondary' : 'soft'}
                  disabled={!canReact}
                  aria-label={`${copy.dislike}: ${card.dislikes}`}
                  aria-pressed={myReaction === 'dislike'}
                  onClick={() => onReaction('dislike')}
                >
                  <ThumbsDownIcon className="size-3" />
                  <span>{card.dislikes}</span>
                  <span className="sr-only">{copy.dislike}</span>
                </Button>
              }
            />
          ) : (
            <Button
              size="sm"
              className="retro-footer-action retro-reaction-button"
              variant={myReaction === 'dislike' ? 'secondary' : 'soft'}
              disabled={!canReact || server?.busy}
              aria-label={`${copy.dislike}: ${card.dislikes}`}
              aria-pressed={myReaction === 'dislike'}
              onClick={() => onReaction('dislike')}
            >
              <ThumbsDownIcon className="size-3" />
              <span>{card.dislikes}</span>
              <span className="sr-only">{copy.dislike}</span>
            </Button>
          )}
        </div>
        {isOwner &&
        (server
          ? card.approval !== 'accepted'
          : !card.isListCreatorComment &&
            card.author.role === 'developer' &&
            card.approval === 'pending') ? (
          <div className="retro-review-actions">
            <Button
              size="sm"
              variant="success"
              aria-label={copy.accept}
              title={copy.accept}
              className="retro-footer-action retro-review-action"
              onClick={() => onApproval('accepted')}
              disabled={server?.busy}
            >
              <CheckIcon
                className="size-3.5"
                stroke="#FFFFFF"
                style={{ color: '#FFFFFF', stroke: '#FFFFFF' }}
              />
            </Button>
            <Button
              size="sm"
              variant="danger"
              aria-label={copy.reject}
              title={copy.reject}
              className="retro-footer-action retro-review-action"
              onClick={() => onApproval('rejected')}
              disabled={server?.busy || Boolean(server && card.approval === 'rejected')}
            >
              <XIcon className="size-3.5" />
            </Button>
          </div>
        ) : canChangeVisibility ? (
          <div className="retro-review-actions">
            <Button
              size="sm"
              variant="ghost"
              className="retro-footer-action retro-visibility-action"
              aria-label={
                card.visibleToDevelopers ? copy.hideFromDevelopers : copy.showToDevelopers
              }
              aria-pressed={card.visibleToDevelopers === true}
              title={card.visibleToDevelopers ? copy.hideFromDevelopers : copy.showToDevelopers}
              onClick={() => onVisibilityChange(card.visibleToDevelopers !== true)}
              disabled={server?.busy}
            >
              {card.visibleToDevelopers ? <EyeIcon /> : <EyeHiddenIcon />}
            </Button>
          </div>
        ) : null}
        {server?.ordering}
      </footer>
      {server && isOwner && Object.values(card.reactionUsers).some((users) => users.length) && (
        <details className="text-xs text-text-muted">
          <summary className="min-h-10 cursor-pointer py-2">{server.reactionsLabel}</summary>
          {(['like', 'dislike'] as const).map(
            (kind) =>
              card.reactionUsers[kind].length > 0 && (
                <p key={kind} className="wrap-anywhere">
                  {kind === 'like' ? copy.likedBy : copy.dislikedBy}{' '}
                  {card.reactionUsers[kind].map((user) => (
                    <bdi className="me-2" key={user.id}>
                      {user.name}
                    </bdi>
                  ))}
                </p>
              ),
          )}
        </details>
      )}
    </article>
  );
}
