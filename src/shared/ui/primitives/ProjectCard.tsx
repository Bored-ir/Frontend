import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';
import { AvatarGroup } from './Avatar';
import { CalendarIcon, ChecklistIcon, FolderIcon, MoreIcon, UsersIcon } from './icons';

export type ProjectCardProps = {
  title: string;
  description?: string;
  taskCountLabel?: string;
  memberCountLabel?: string;
  dateLabel?: string;
  people?: Array<{ name: string }>;
  onMenuClick?: () => void;
  menuSlot?: ReactNode;
  surface?: UiSurface;
  className?: string;
};

export function ProjectCard({
  title,
  description,
  taskCountLabel,
  memberCountLabel,
  dateLabel,
  people,
  onMenuClick,
  menuSlot,
  surface = 'solid',
  className,
}: ProjectCardProps) {
  return (
    <article
      className={cn(
        'space-y-3 rounded-card p-card',
        surface === 'glass'
          ? cn(glassPanelClass, 'rounded-card')
          : 'border border-border bg-surface shadow-sm',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <FolderIcon className="size-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="text-sm font-semibold text-text">{title}</h3>
            {description ? (
              <p className="text-xs leading-5 text-text-muted">{description}</p>
            ) : null}
          </div>
        </div>
        {menuSlot ??
          (onMenuClick ? (
            <button
              type="button"
              aria-label={`More actions for ${title}`}
              onClick={onMenuClick}
              className="rounded-md p-1.5 text-text-muted hover:bg-surface-2 hover:text-text"
            >
              <MoreIcon className="size-4" />
            </button>
          ) : null)}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
        {taskCountLabel ? (
          <span className="inline-flex items-center gap-1">
            <ChecklistIcon className="size-3.5" />
            {taskCountLabel}
          </span>
        ) : null}
        {memberCountLabel ? (
          <span className="inline-flex items-center gap-1">
            <UsersIcon className="size-3.5" />
            {memberCountLabel}
          </span>
        ) : null}
        {dateLabel ? (
          <span className="inline-flex items-center gap-1">
            <CalendarIcon className="size-3.5" />
            {dateLabel}
          </span>
        ) : null}
      </div>

      {people && people.length > 0 ? <AvatarGroup people={people} max={4} /> : null}
    </article>
  );
}
