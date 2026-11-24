import { ActivityItem } from '../../../shared/ui/compositions/ActivityItem';
import type { UiSurface } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput } from '../../../shared/ui/primitives/Input';
import { SendIcon } from '../../../shared/ui/primitives/icons';
import type { SprintTask } from '../types/task-types';

export function TaskActivity({
  task,
  locale,
  onComment,
  draft,
  onDraftChange,
  surface = 'solid',
}: {
  task: SprintTask;
  locale: 'en' | 'fa';
  onComment: (id: string, body: string) => void;
  draft: string;
  onDraftChange: (value: string) => void;
  surface?: UiSurface;
}) {
  const fa = locale === 'fa';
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
            {comment.body}
          </ActivityItem>
        ))
      ) : (
        <p className="sprint-detail-empty">
          {fa ? 'گفت‌وگو را شروع کنید.' : 'Start the conversation.'}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.trim()) return;
          onComment(task.id, draft);
          onDraftChange('');
        }}
      >
        <TextInput
          surface={surface}
          aria-label={fa ? 'نظر جدید' : 'Add a comment'}
          value={draft}
          placeholder={fa ? 'نظر خود را بنویسید…' : 'Add a comment…'}
          onChange={(event) => onDraftChange(event.target.value)}
        />
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          disabled={!draft.trim()}
          aria-label={fa ? 'ارسال نظر' : 'Send comment'}
        >
          <SendIcon />
        </Button>
      </form>
    </section>
  );
}
