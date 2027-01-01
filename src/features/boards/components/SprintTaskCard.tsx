import type { TaskPriority } from '../../../shared/lib/task-priority';
import type { ReactNode, Ref } from 'react';
import { Badge, PriorityChip } from '../../../shared/ui/primitives/Badge';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { ProgressBar } from '../../../shared/ui/primitives/Progress';
import { CommentIcon } from '../../../shared/ui/primitives/icons';
import { labelColorStyles } from '../../tasks/lib/label-colors';
import type { TaskLabelColor } from '../../tasks/lib/card-defaults';
import { MemberAvatarGroup, type MemberAvatarPerson } from '../../profile/profile';
import './sprint-task-card.css';

type Props = {
  heading?: 'h3' | 'h4';
  title: string;
  taskId: string;
  completed: boolean;
  completionLabel: string;
  completionPending: boolean;
  onCompletedChange?: ((completed: boolean) => void) | undefined;
  selected: boolean;
  onOpen: () => void;
  openRef: Ref<HTMLButtonElement>;
  priority: { value: TaskPriority; label: string };
  tags: Array<{ label: string; className?: string; color?: TaskLabelColor }>;
  people: MemberAvatarPerson[];
  commentCount?: number;
  progress?: { value: number; max: number; label: string };
  actions?: ReactNode;
  metadata: ReactNode;
};

export function SprintTaskCard({
  heading: Heading = 'h4',
  title,
  taskId,
  completed,
  completionLabel,
  completionPending,
  onCompletedChange,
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
        <div className="sprint-task-card__top-end">
          {priority && (
            <PriorityChip
              priority={priority.value}
              label={priority.label}
              className="sprint-priority"
            />
          )}
          {actions ? <div className="sprint-task-card__actions">{actions}</div> : null}
        </div>
      </div>
      <div className="sprint-task-card__heading">
        <Checkbox
          className="sprint-task-card__completion"
          shape="circle"
          hideLabel
          label={completionLabel}
          checked={completed}
          disabled={!onCompletedChange}
          aria-disabled={completionPending || undefined}
          onChange={(event) => {
            if (!completionPending) onCompletedChange?.(event.currentTarget.checked);
          }}
        />
        <Heading className="sprint-task-card__title">
          <button
            type="button"
            ref={openRef}
            className="sprint-task-card__open"
            onClick={onOpen}
            aria-pressed={selected}
          >
            <bdi>{title}</bdi>
          </button>
        </Heading>
      </div>
      {progress && (
        <ProgressBar
          {...progress}
          className="sprint-task-card__progress"
          fillClassName="sprint-progress-fill"
        />
      )}
      {tags && tags.length > 0 && (
        <div className="sprint-task-card__tags">
          {tags.map((tag) =>
            tag.color ? (
              <span
                key={tag.label}
                className="sprint-task-label"
                style={{ backgroundColor: labelColorStyles[tag.color].fill }}
              >
                {tag.label}
              </span>
            ) : (
              <Badge key={tag.label} className={tag.className}>
                {tag.label}
              </Badge>
            ),
          )}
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
        {people && people.length > 0 && (
          <MemberAvatarGroup className="sprint-task-card__people" people={people} max={2} />
        )}
      </div>
    </article>
  );
}
