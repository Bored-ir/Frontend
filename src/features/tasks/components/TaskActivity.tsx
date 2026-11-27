import { useRef, useState } from 'react';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { ActivityItem } from '../../../shared/ui/compositions/ActivityItem';
import type { UiSurface } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput } from '../../../shared/ui/primitives/Input';
import { SendIcon } from '../../../shared/ui/primitives/icons';
import type { SprintTask } from '../types/task-types';

export function TaskActivity({
  canComment = true,
  canModerate = false,
  accountId,
  onEditComment,
  onDeleteComment,
  task,
  locale,
  onComment,
  draft,
  onDraftChange,
  surface = 'solid',
}: {
  canComment?: boolean;
  canModerate?: boolean;
  accountId?: string | null | undefined;
  onEditComment?: ((id: string, commentId: string, body: string) => Promise<void>) | undefined;
  onDeleteComment?: ((id: string, commentId: string) => Promise<void>) | undefined;
  task: SprintTask;
  locale: 'en' | 'fa';
  onComment: (id: string, body: string) => void | Promise<void>;
  draft: string;
  onDraftChange: (value: string) => void;
  surface?: UiSurface;
}) {
  const fa = locale === 'fa';
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [remove, setRemove] = useState<string | null>(null);
  const busy = useRef(false);
  async function save(operation: () => void | Promise<void>, done: () => void) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError('');
    try {
      await operation();
      done();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <section className="sprint-task-activity" aria-label={fa ? 'فعالیت' : 'Activity'}>
      <header>
        <h3>{fa ? 'فعالیت' : 'Activity'}</h3>
        <span>
          {task.comments.length} {fa ? 'نظر' : task.comments.length === 1 ? 'comment' : 'comments'}
        </span>
      </header>
      {task.comments.length ? (
        task.comments.map((comment) => (
          <ActivityItem
            key={comment.id}
            author={comment.author}
            dateTime={comment.createdAt}
            timeLabel={new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              timeZone: 'Asia/Tehran',
              calendar: 'gregory',
            }).format(new Date(comment.createdAt))}
          >
            <p className="sprint-comment-copy" dir="auto">
              {comment.body}
            </p>
            {canComment && (canModerate || comment.authorId === accountId) && (
              <div>
                {onEditComment && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => {
                      setEditing(comment.id);
                      setText(comment.body);
                    }}
                  >
                    {fa ? 'ویرایش نظر' : 'Edit comment'}
                  </Button>
                )}
                {onDeleteComment && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => setRemove(comment.id)}
                  >
                    {fa ? 'حذف نظر' : 'Delete comment'}
                  </Button>
                )}
              </div>
            )}
            {editing === comment.id && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (onEditComment)
                    void save(
                      () => onEditComment(task.id, comment.id, text),
                      () => setEditing(null),
                    );
                }}
              >
                <TextInput
                  label={fa ? 'متن نظر' : 'Comment text'}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  disabled={pending}
                />
                <Button type="submit" disabled={pending || !text.trim()}>
                  {fa ? 'ذخیره نظر' : 'Save comment'}
                </Button>
                <Button disabled={pending} onClick={() => setEditing(null)}>
                  {fa ? 'انصراف' : 'Cancel'}
                </Button>
              </form>
            )}
          </ActivityItem>
        ))
      ) : (
        <p className="sprint-detail-empty">
          {fa ? 'گفت‌وگو را شروع کنید.' : 'Start the conversation.'}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.trim()) return;
          void save(
            () => onComment(task.id, draft),
            () => onDraftChange(''),
          );
        }}
      >
        <TextInput
          surface={surface}
          containerClassName="sprint-comment-input"
          aria-label={fa ? 'نظر جدید' : 'Add a comment'}
          disabled={pending || !canComment}
          value={draft}
          placeholder={fa ? 'نظر خود را بنویسید…' : 'Write a comment…'}
          onChange={(event) => onDraftChange(event.target.value)}
        />
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          disabled={pending || !canComment || !draft.trim()}
          aria-label={fa ? 'ارسال نظر' : 'Send comment'}
        >
          <SendIcon />
        </Button>
      </form>
      <Modal
        open={Boolean(remove)}
        title={fa ? 'حذف نظر' : 'Delete comment'}
        onClose={() => {
          if (!pending) setRemove(null);
        }}
        footer={
          <>
            <Button disabled={pending} onClick={() => setRemove(null)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              disabled={pending}
              onClick={() => {
                if (remove && onDeleteComment)
                  void save(
                    () => onDeleteComment(task.id, remove),
                    () => setRemove(null),
                  );
              }}
            >
              {fa ? 'حذف' : 'Delete permanently'}
            </Button>
          </>
        }
      >
        <p>{fa ? 'این کار قابل بازگشت نیست.' : 'This cannot be undone.'}</p>
        {error && <p role="alert">{error}</p>}
      </Modal>
    </section>
  );
}
