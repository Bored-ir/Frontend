import type { ReactNode } from 'react';
import { Avatar } from '../primitives/Avatar';

export type ActivityItemProps = {
  author: string;
  dateTime: string;
  timeLabel: string;
  children: ReactNode;
};
export function ActivityItem({ author, dateTime, timeLabel, children }: ActivityItemProps) {
  return (
    <article className="flex min-w-0 items-start gap-3">
      <Avatar name={author} size="sm" />
      <div className="min-w-0 flex-1 space-y-2">
        <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-sm font-medium text-text">{author}</p>
          <time dateTime={dateTime} className="text-xs text-text-muted">
            {timeLabel}
          </time>
        </header>
        <div className="text-sm text-text-muted [overflow-wrap:anywhere]">{children}</div>
      </div>
    </article>
  );
}
