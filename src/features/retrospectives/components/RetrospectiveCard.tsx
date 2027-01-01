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
import { MemberAvatar, type MemberAvatarColors } from '../../profile/profile';
import { Button, type ButtonProps } from '../../../shared/ui/primitives/Button';
import {
  CheckIcon,
  EyeIcon,
  MoreIcon,
  TrashIcon,
  XIcon,
} from '../../../shared/ui/primitives/icons';
import { OverlayPortal } from '../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../shared/ui/overlays/useAnchoredPanel';
import { EyeHiddenIcon, PinIcon, ThumbsDownIcon, ThumbsUpIcon } from './RetrospectiveIcons';

type ReactionUserPopoverProps = {
  trigger: ReactElement<ButtonProps>;
  users: RetrospectiveReactionUser[];
  label: string;
  delay?: number;
};

function ReactionUserPopover({ trigger, users, label, delay }: ReactionUserPopoverProps) {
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
    }, delay ?? 3000);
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
        if (delay === undefined) scheduleOpen();
        else {
          clearCloseTimer();
          clearShowTimer();
          setOpen(true);
        }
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
  /** Shared board member id used to load the author's avatar and profile link (API entries). */
  authorId?: string;
  /** Roster-provided initials colors shown when the author has no profile image. */
  authorColors?: MemberAvatarColors;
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
    dateLabel: ReactNode;
    statusLabel: string;
    published?: ReactNode;
    detailsLabel: string;
    reactionsLabel: string;
    ordering?: ReactNode;
    busy: boolean;
  };
};

export function RetrospectiveCard({
  card,
  authorId,
  authorColors,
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
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailsId = useId();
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
      lang={language}
      className={`retro-thought-card${card.isListCreatorComment ? ' retro-thought-card--pinned' : canDelete ? ' retro-thought-card--has-delete-action' : ''} space-y-1.5 rounded-card border border-border bg-surface p-2.5 shadow-sm`}
    >
      {card.isListCreatorComment ? (
        <span
          role="img"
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
        {authorId && !card.anonymous ? (
          <MemberAvatar
            userId={authorId}
            name={authorName}
            size="sm"
            className="retro-thought-card__avatar"
            {...(authorColors ?? {})}
          />
        ) : (
          <Avatar name={authorName} size="sm" className="retro-thought-card__avatar" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-text wrap-anywhere">
            <bdi>{authorName}</bdi>
          </p>
          <p className="flex min-w-0 items-center gap-1 text-xs text-text-muted">
            {(card.anonymous || card.author.jobTitle) && (
              <>
                <bdi className="min-w-0 truncate">
                  {card.anonymous ? copy.verifiedContributor : card.author.jobTitle}
                </bdi>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="shrink-0">{server?.dateLabel ?? copy[card.createdLabel]}</span>
          </p>
        </div>
      </header>
      <p dir="auto" className="whitespace-pre-wrap text-xs leading-[1.55] text-text wrap-anywhere">
        {card.content}
      </p>
      <footer className="flex flex-wrap items-center justify-between gap-1 border-t border-border pt-1.5">
        <div className="flex gap-1.5">
          {(['like', 'dislike'] as const).map((kind) => {
            const label = kind === 'like' ? copy.like : copy.dislike;
            const count = kind === 'like' ? card.likes : card.dislikes;
            const Icon = kind === 'like' ? ThumbsUpIcon : ThumbsDownIcon;
            const users = card.reactionUsers[kind];
            const vote = (
              <Button
                key={kind}
                size="sm"
                className="retro-footer-action retro-reaction-button"
                variant={myReaction === kind ? 'secondary' : 'soft'}
                disabled={server ? undefined : !canReact}
                aria-disabled={server && (!canReact || server.busy) ? true : undefined}
                aria-label={`${label}: ${count}`}
                aria-pressed={myReaction === kind}
                onClick={() => {
                  if (canReact && !server?.busy) onReaction(kind);
                }}
              >
                <Icon className="size-4" filled={myReaction === kind} />
                <span>{count}</span>
              </Button>
            );
            return isOwner && (!server || users.length > 0) ? (
              <ReactionUserPopover
                key={kind}
                users={users}
                label={kind === 'like' ? copy.likedBy : copy.dislikedBy}
                trigger={vote}
                {...(server ? { delay: 220 } : {})}
              />
            ) : (
              vote
            );
          })}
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
              <CheckIcon className="retro-review-action__icon size-3.5" />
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
              <XIcon className="retro-review-action__icon size-3.5" />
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
        {server && isOwner && (
          <button
            type="button"
            className="retro-footer-action retro-details-trigger ms-auto grid w-7 cursor-pointer place-items-center rounded-control hover:bg-surface-2 focus-visible:shadow-focus"
            aria-expanded={detailsOpen}
            aria-controls={detailsId}
            onClick={() => setDetailsOpen(!detailsOpen)}
            aria-label={server.detailsLabel}
            title={server.detailsLabel}
          >
            <MoreIcon className="size-4" />
          </button>
        )}
      </footer>
      {server && !isOwner && server.ordering}
      {server && isOwner && (
        <div
          hidden={!detailsOpen}
          id={detailsId}
          className="space-y-1.5 pt-2 text-xs text-text-muted"
        >
          {server.published || <p>{server.statusLabel}</p>}
          {server.ordering}
          {Object.values(card.reactionUsers).some((users) => users.length) && (
            <section aria-label={server.reactionsLabel}>
              {(['like', 'dislike'] as const).map((kind) => {
                const users = card.reactionUsers[kind];
                if (!users.length) return null;
                return (
                  <div key={kind}>
                    <p className="font-bold">{kind === 'like' ? copy.likedBy : copy.dislikedBy}:</p>
                    <ul className="mb-1 max-h-40 overflow-auto wrap-anywhere">
                      {users.map((user) => (
                        <li key={user.id}>
                          <bdi>{user.name}</bdi>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}
    </article>
  );
}
