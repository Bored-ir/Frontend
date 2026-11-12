import type { TaskPriority } from '../../../shared/lib/task-priority';
import type { ReactNode, Ref } from 'react';
import { AvatarGroup } from '../../../shared/ui/primitives/Avatar';
import { Badge, PriorityChip } from '../../../shared/ui/primitives/Badge';
import { ProgressBar } from '../../../shared/ui/primitives/Progress';
import { CommentIcon } from '../../../shared/ui/primitives/icons';
import './sprint-task-card.css';

type Props = {
  title: string;
  taskId: string;
  completed: boolean;
  selected: boolean;
  onOpen: () => void;
  openRef: Ref<HTMLButtonElement>;
  priority: { value: TaskPriority; label: string };
  tags: Array<{ label: string; className?: string }>;
  people: Array<{ name: string }>;
  commentCount?: number;
  progress?: { value: number; max: number; label: string };
  actions: ReactNode;
  metadata: ReactNode;
};

export function SprintTaskCard({
  title,
  taskId,
  completed,
  selected,
  onOpen,
  openRef,
  priority,
  tags,
  people,
  commentCount,
  progress,
  actions,
  metadata,
}: Props) {
  return (
    <article
      className="sprint-task-card w-full border shadow-sm"
      data-selected={selected || undefined}
      data-task-key={taskId}
      data-completed={completed || undefined}
    >
      <div className="sprint-task-card__top">
        <bdi className="sprint-task-card__key">{taskId}</bdi>
        {priority && (
          <PriorityChip
            priority={priority.value}
            label={priority.label}
            className="sprint-priority"
          />
        )}
      </div>
      <h3 className="sprint-task-card__title">
        {onOpen ? (
          <button
            type="button"
            ref={openRef}
            className="sprint-task-card__open"
            onClick={onOpen}
            aria-pressed={selected}
          >
            {title}
          </button>
        ) : (
          title
        )}
      </h3>
      {progress && (
        <ProgressBar
          {...progress}
          className="sprint-task-card__progress"
          fillClassName="sprint-progress-fill"
        />
      )}
      {tags && tags.length > 0 && (
        <div className="sprint-task-card__tags">
          {tags.map((tag) => (
            <Badge key={tag.label} className={tag.className}>
              {tag.label}
            </Badge>
          ))}
        </div>
      )}
      <div className="sprint-task-card__bottom">
        <div className="sprint-task-card__metadata">
          {metadata}
          {typeof commentCount === 'number' && (
            <span aria-label={`${commentCount} comments`}>
              <CommentIcon />
              {commentCount}
            </span>
          )}
        </div>
        {people && people.length > 0 && <AvatarGroup people={people} max={2} />}
      </div>
      {actions && <div className="sprint-task-card__actions">{actions}</div>}
    </article>
  );
}
