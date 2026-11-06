import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';
import { AvatarGroup } from './Avatar';
import { Badge, PriorityChip, type PriorityTone, type StatusTone } from './Badge';
import { ProgressBar } from './Progress';
import { Checkbox } from './Checkbox';
import { CommentIcon, PaperclipIcon } from './icons';
import './task-card.css';

export type TaskCardProps = {
  title: string;
  description?: string;
  taskId?: string;
  completed?: boolean;
  onCompletedChange?: (completed: boolean) => void;
  status?: { tone: StatusTone; label: string };
  tags?: Array<{ label: string; className?: string }>;
  people?: Array<{ name: string }>;
  commentCount?: number;
  attachmentCount?: number;
  dueLabel?: string;
  compact?: boolean;
  footer?: ReactNode;
  surface?: UiSurface;
  className?: string;
  layout?: 'default' | 'sprint';
  priority?: { value: PriorityTone; label: string };
  progress?: { value: number; max: number; label: string };
  selected?: boolean;
  onOpen?: () => void;
  actions?: ReactNode;
  metadata?: ReactNode;
};

export function TaskCard({
  title,
  description,
  taskId,
  completed = false,
  onCompletedChange,
  status,
  tags,
  people,
  commentCount,
  attachmentCount,
  dueLabel,
  compact = false,
  footer,
  surface = 'solid',
  className,
  layout = 'default',
  priority,
  progress,
  selected = false,
  onOpen,
  actions,
  metadata,
}: TaskCardProps) {
  return (
    <article
      className={cn(
        'w-full max-w-task-card rounded-card p-card',
        layout === 'default' && (compact ? 'space-y-2' : 'space-y-3'),
        surface === 'glass'
          ? cn(glassPanelClass, 'rounded-card')
          : 'border border-border bg-surface shadow-sm',
        className,
        layout === 'sprint' && 'sprint-task-card',
      )}
      data-selected={selected || undefined}
      data-task-key={taskId}
      data-completed={completed || undefined}
    >
      {layout === 'sprint' ? (
        <>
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
              {typeof attachmentCount === 'number' && (
                <span aria-label={`${attachmentCount} attachments`}>
                  <PaperclipIcon />
                  {attachmentCount}
                </span>
              )}
              {dueLabel && <span>{dueLabel}</span>}
            </div>
            {people && people.length > 0 && <AvatarGroup people={people} max={2} />}
            {footer}
          </div>
          {actions && <div className="sprint-task-card__actions">{actions}</div>}
        </>
      ) : (
        <>
          <div className="flex items-start gap-2">
            {onCompletedChange ? (
              <Checkbox
                label={title}
                hideLabel
                checked={completed}
                onChange={(event) => onCompletedChange(event.target.checked)}
                className="mt-0.5"
              />
            ) : (
              <span
                className={cn(
                  'mt-1.5 size-2 shrink-0 rounded-full',
                  status?.tone === 'done'
                    ? 'bg-success'
                    : status?.tone === 'blocked'
                      ? 'bg-danger'
                      : 'bg-primary',
                )}
                aria-hidden
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={cn(
                    'text-sm font-semibold text-text',
                    completed && 'line-through opacity-70',
                  )}
                >
                  {title}
                </h3>
                {taskId ? <span className="text-xs text-text-muted">{taskId}</span> : null}
                {status ? <Badge tone={status.tone}>{status.label}</Badge> : null}
              </div>
              {description && !compact ? (
                <p className="text-xs leading-5 text-text-muted">{description}</p>
              ) : null}
            </div>
          </div>

          {(tags && tags.length > 0) || dueLabel ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {tags?.map((tag) => (
                <span
                  key={tag.label}
                  className={cn(
                    'rounded-full bg-info-soft px-2 py-0.5 text-[0.7rem] font-medium text-info-foreground',
                    tag.className,
                  )}
                >
                  {tag.label}
                </span>
              ))}
              {dueLabel ? <span className="text-xs text-text-muted">{dueLabel}</span> : null}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            {people && people.length > 0 ? <AvatarGroup people={people} max={3} /> : <span />}
            <div className="flex items-center gap-3 text-xs text-text-muted">
              {typeof commentCount === 'number' ? (
                <span className="inline-flex items-center gap-1">
                  <CommentIcon className="size-3.5" />
                  {commentCount}
                </span>
              ) : null}
              {typeof attachmentCount === 'number' ? (
                <span className="inline-flex items-center gap-1">
                  <PaperclipIcon className="size-3.5" />
                  {attachmentCount}
                </span>
              ) : null}
              {footer}
            </div>
          </div>
        </>
      )}
    </article>
  );
}
