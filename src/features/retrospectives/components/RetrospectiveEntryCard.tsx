import { formatTimestamp, type Language } from '../../../shared/config/locale';
import { formatRelativeTime } from '../../../shared/lib/format-relative-time';
import { Button } from '../../../shared/ui/primitives/Button';
import { ChevronDownIcon, GripIcon } from '../../../shared/ui/primitives/icons';
import type { RetroEntry } from '../api/retrospective-schemas';
import type { RetroController } from '../hooks/useRetrospectiveQueries';
import { retroApiCopy, translations } from '../lib/translations';
import type { ReactionKind } from '../types/retrospective';
import { RetrospectiveCard } from './RetrospectiveCard';
import type { MemberAvatarColors } from '../../profile/profile';

const dragType = 'application/x-karboard-retro-entry';

export function RetrospectiveEntryCard({
  entry,
  now,
  author,
  authorColors,
  isAdmin,
  accountId,
  language,
  controller,
  canDelete,
  onDelete,
  onMove,
  onDropEntry,
  earlier,
  later,
}: {
  entry: RetroEntry;
  now: Date;
  author: string | undefined;
  authorColors?: MemberAvatarColors | undefined;
  isAdmin: boolean;
  accountId: number | null;
  language: Language;
  controller: RetroController;
  canDelete: boolean;
  onDelete: () => void;
  onMove: (step: -1 | 1) => void;
  onDropEntry: (id: number) => void;
  earlier: boolean;
  later: boolean;
}) {
  const copy = translations[language];
  const apiCopy = retroApiCopy[language];
  const { writer, actions, permissions } = controller;
  const role = isAdmin ? 'owner' : 'developer';
  const reactionUsers = (kind: ReactionKind) =>
    isAdmin
      ? entry.reaction_users[kind].map((user) => ({
          id: String(user.id),
          name: user.display_name,
        }))
      : [];
  const status =
    entry.status === 'rejected'
      ? apiCopy.statusRejected
      : entry.status === 'pending'
        ? copy.pending
        : entry.is_visible
          ? copy.accepted
          : apiCopy.statusHidden;

  const reorderable = earlier || later;
  return (
    <div
      onDragOver={(event) => {
        if (reorderable && !writer.busy && event.dataTransfer.types.includes(dragType)) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
        }
      }}
      onDrop={(event) => {
        if (!reorderable || writer.busy || !event.dataTransfer.types.includes(dragType)) return;
        event.preventDefault();
        const id = Number(event.dataTransfer.getData(dragType));
        if (Number.isSafeInteger(id)) onDropEntry(id);
      }}
    >
      <RetrospectiveCard
        role={role}
        {...(entry.is_anonymous ? {} : { authorId: String(entry.created_by) })}
        {...(authorColors ? { authorColors } : {})}
        card={{
          id: String(entry.id),
          author: {
            id: String(entry.created_by),
            name: author || apiCopy.unknownAuthor,
            role: 'developer',
            jobTitle: '',
          },
          content: entry.content,
          createdLabel: 'justNow',
          anonymous: entry.is_anonymous,
          isListCreatorComment: entry.is_initial,
          likes: entry.reactions.like,
          dislikes: entry.reactions.dislike,
          approval: entry.status,
          visibleToDevelopers: entry.is_visible,
          reactions: { [role]: entry.my_reaction },
          reactionUsers: { like: reactionUsers('like'), dislike: reactionUsers('dislike') },
        }}
        currentUserId={String(accountId)}
        isOwner={isAdmin}
        canReact={Boolean(permissions?.canReact(entry))}
        copy={copy}
        language={language}
        onApproval={(status) => {
          void actions.review(entry, { status });
        }}
        onReaction={(reaction) => {
          void actions.react(entry, reaction);
        }}
        onVisibilityChange={(is_visible) => {
          void actions.review(entry, { is_visible });
        }}
        onDelete={onDelete}
        server={{
          canDelete,
          dateLabel: (
            <time dateTime={entry.created_at} title={formatTimestamp(entry.created_at, language)}>
              {formatRelativeTime(entry.created_at, now, language === 'fa' ? 'fa-IR' : 'en-US')}
            </time>
          ),
          statusLabel: status,
          detailsLabel: apiCopy.entryDetails,
          reactionsLabel: apiCopy.reactions,
          busy: writer.busy,
          published: isAdmin && entry.published_by && (
            <p className="text-xs text-text-muted">
              {apiCopy.publishedBy} <bdi>{entry.published_by.display_name}</bdi>{' '}
              {entry.published_at && (
                <time dateTime={entry.published_at}>
                  {formatTimestamp(entry.published_at, language)}
                </time>
              )}
            </p>
          ),
          ordering: reorderable && (
            <div className="flex gap-1">
              <span
                className="retro-entry-drag-handle"
                aria-hidden="true"
                draggable={!writer.busy}
                onDragStart={(event) => {
                  event.dataTransfer.setData(dragType, String(entry.id));
                  event.dataTransfer.effectAllowed = 'move';
                }}
              >
                <GripIcon />
              </span>
              <Button
                size="icon"
                variant="ghost"
                aria-label={apiCopy.moveEarlier}
                aria-disabled={writer.busy || !earlier}
                onClick={() => {
                  if (!writer.busy && earlier) onMove(-1);
                }}
              >
                <ChevronDownIcon className="rotate-180" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={apiCopy.moveLater}
                aria-disabled={writer.busy || !later}
                onClick={() => {
                  if (!writer.busy && later) onMove(1);
                }}
              >
                <ChevronDownIcon />
              </Button>
            </div>
          ),
        }}
      />
    </div>
  );
}
