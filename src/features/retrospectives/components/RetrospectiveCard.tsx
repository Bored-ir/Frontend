import type {
  RetrospectiveCard as CardModel,
  RetrospectiveLanguage,
  RetrospectiveRole,
} from '../types/retrospective';
import type { RetrospectiveCopy } from '../lib/translations';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Button } from '../../../shared/ui/primitives/Button';
import { CheckIcon, EyeIcon, TrashIcon, XIcon } from '../../../shared/ui/primitives/icons';
import { EyeHiddenIcon, PinIcon, ThumbsDownIcon, ThumbsUpIcon } from './RetrospectiveIcons';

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
}: Props) {
  if (card.approval === 'rejected' || (!isOwner && card.approval !== 'accepted')) return null;
  const myReaction = card.reactions[role] ?? null;
  const authorName = card.anonymous ? copy.anonymousFeedback : card.author.name;
  const canDelete = card.author.id === currentUserId && !card.isListCreatorComment;
  const canChangeVisibility = isOwner && !card.isListCreatorComment && card.approval === 'accepted';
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
      ) : canDelete ? (
        <button
          type="button"
          className="retro-thought-card__delete"
          aria-label={copy.deleteComment}
          title={copy.deleteComment}
          onClick={onDelete}
        >
          <TrashIcon />
        </button>
      ) : null}
      <header className="flex min-w-0 items-center gap-2">
        <Avatar name={authorName} size="sm" className="retro-thought-card__avatar" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-text">{authorName}</p>
          <p className="flex min-w-0 items-center gap-1 text-xs text-text-muted">
            <span className="min-w-0 truncate">
              {card.anonymous ? (
                copy.verifiedContributor
              ) : (
                <bdi dir={language === 'fa' ? 'ltr' : undefined}>{card.author.jobTitle}</bdi>
              )}
            </span>
            <span className="shrink-0">· {copy[card.createdLabel]}</span>
          </p>
        </div>
      </header>
      <p className="whitespace-pre-wrap text-xs leading-[1.55] text-text wrap-anywhere">
        {card.content}
      </p>
      <footer className="flex items-center justify-between gap-2 border-t border-border pt-1.5">
        <div className="flex gap-1.5">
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
        </div>
        {isOwner &&
        !card.isListCreatorComment &&
        card.author.role === 'developer' &&
        card.approval === 'pending' ? (
          <div className="retro-review-actions">
            <Button
              size="sm"
              variant="success"
              aria-label={copy.accept}
              title={copy.accept}
              className="retro-footer-action retro-review-action"
              onClick={() => onApproval('accepted')}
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
            >
              {card.visibleToDevelopers ? <EyeIcon /> : <EyeHiddenIcon />}
            </Button>
          </div>
        ) : null}
      </footer>
    </article>
  );
}
