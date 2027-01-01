import { useRef, useState } from 'react';
import { Avatar } from '../../../../shared/ui/primitives/Avatar';
import { Button } from '../../../../shared/ui/primitives/Button';
import { MemberAvatar } from '../../../profile/profile';
import type { TaskComment, TaskPerson } from '../../types/task-types';
import type { CardActivityEvent as TaskActivityEvent } from '../../lib/card-defaults';
import { MarkdownRichEditor } from '../editor/MarkdownRichEditor';
import { MarkdownView } from '../editor/MarkdownView';

function formatStamp(value: string, locale: 'en' | 'fa') {
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Tehran',
    calendar: 'gregory',
  }).format(new Date(value));
}

export function CardActivityFeed({
  comments,
  activity,
  people,
  locale,
  canComment = true,
  canModerate = false,
  accountId = null,
  draft,
  onDraftChange,
  onComment,
  onEditComment,
  onDeleteComment,
}: {
  comments: TaskComment[];
  activity: TaskActivityEvent[];
  people?: TaskPerson[];
  locale: 'en' | 'fa';
  canComment?: boolean;
  canModerate?: boolean;
  accountId?: string | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onComment: (body: string) => void | Promise<void>;
  onEditComment?: (id: string, body: string) => void | Promise<void>;
  onDeleteComment?: (id: string) => void | Promise<void>;
}) {
  const fa = locale === 'fa';
  const [showDetails, setShowDetails] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const memberById = new Map((people ?? []).map((person) => [person.id, person]));

  const timeline = [
    ...comments.map((comment) => ({
      kind: 'comment' as const,
      id: comment.id,
      at: comment.createdAt,
      comment,
    })),
    ...activity.map((event) => ({
      kind: 'activity' as const,
      id: event.id,
      at: event.createdAt,
      event,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  async function save(operation: () => void | Promise<void>, done?: () => void) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError('');
    try {
      await operation();
      done?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : fa ? 'ذخیره نشد.' : 'Could not save.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function canManageComment(comment: TaskComment) {
    return canModerate || (accountId !== null && comment.authorId === accountId);
  }

  return (
    <section
      className="card-details-section"
      aria-label={fa ? 'نظرها و فعالیت' : 'Comments and activity'}
    >
      <header>
        <h3>{fa ? 'نظرها و فعالیت' : 'Comments and activity'}</h3>
        <Button variant="ghost" size="sm" onClick={() => setShowDetails((value) => !value)}>
          {showDetails
            ? fa
              ? 'پنهان کردن جزئیات'
              : 'Hide details'
            : fa
              ? 'نمایش جزئیات'
              : 'Show details'}
        </Button>
      </header>
      {canComment && (
        <div className="mb-4">
          <MarkdownRichEditor
            value={draft}
            onChange={onDraftChange}
            toolbar="comment"
            locale={locale}
            placeholder={fa ? 'نظر بنویسید…' : 'Write a comment…'}
            showActions
            saveDisabled={pending || !draft.trim()}
            saveLabel={fa ? 'ذخیره' : 'Save'}
            cancelLabel={fa ? 'انصراف' : 'Cancel'}
            onSave={() => {
              if (!draft.trim()) return;
              void save(
                () => onComment(draft.trim()),
                () => onDraftChange(''),
              );
            }}
            onCancel={() => onDraftChange('')}
            ariaLabel={fa ? 'نظر جدید' : 'New comment'}
          />
        </div>
      )}
      {error ? (
        <p role="alert" className="mb-3 text-sm text-danger-foreground">
          {error}
        </p>
      ) : null}
      {!showDetails ? (
        <p className="text-sm text-text-muted">
          {fa ? 'جزئیات فعالیت پنهان است.' : 'Activity details are hidden.'}
        </p>
      ) : (
        timeline.map((entry) => {
          if (entry.kind === 'activity') {
            return (
              <div key={entry.id} className="card-activity-item">
                <Avatar name={entry.event.actor} size="sm" />
                <div>
                  <p className="card-activity-meta m-0">
                    <strong>{entry.event.actor}</strong> {entry.event.action}
                  </p>
                  <p className="card-activity-time m-0">
                    {formatStamp(entry.event.createdAt, locale)}
                  </p>
                </div>
              </div>
            );
          }
          const comment = entry.comment;
          const editing = editingId === comment.id;
          const manage = canComment && canManageComment(comment);
          const member = comment.authorId ? memberById.get(comment.authorId) : undefined;
          return (
            <div key={comment.id} className="card-activity-item">
              {comment.authorId ? (
                <MemberAvatar
                  userId={comment.authorId}
                  name={comment.author}
                  size="sm"
                  {...(member ?? {})}
                />
              ) : (
                <Avatar name={comment.author} size="sm" />
              )}
              <div className="min-w-0">
                <p className="card-activity-meta m-0">
                  <strong>{comment.author}</strong>
                </p>
                <p className="card-activity-time m-0">{formatStamp(comment.createdAt, locale)}</p>
                {editing ? (
                  <div className="card-comment-box mt-2" data-editing="true">
                    <MarkdownRichEditor
                      value={editDraft}
                      onChange={setEditDraft}
                      toolbar="comment"
                      locale={locale}
                      showActions
                      saveDisabled={pending || !editDraft.trim()}
                      onSave={() => {
                        if (!editDraft.trim() || !onEditComment) return;
                        void save(
                          () => onEditComment(comment.id, editDraft.trim()),
                          () => setEditingId(null),
                        );
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  </div>
                ) : (
                  <div
                    className="card-comment-box mt-2"
                    onDoubleClick={() => {
                      if (!manage || !onEditComment || pending) return;
                      setEditingId(comment.id);
                      setEditDraft(comment.body);
                    }}
                  >
                    <MarkdownView value={comment.body} className="text-sm" />
                  </div>
                )}
                {manage && !editing && (
                  <div className="card-comment-actions">
                    {onEditComment ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => {
                          setEditingId(comment.id);
                          setEditDraft(comment.body);
                        }}
                      >
                        {fa ? 'ویرایش' : 'Edit'}
                      </Button>
                    ) : null}
                    {onDeleteComment ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => {
                          void save(() => onDeleteComment(comment.id));
                        }}
                      >
                        {fa ? 'حذف' : 'Delete'}
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
