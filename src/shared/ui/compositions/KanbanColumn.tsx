import { useId, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';

export type KanbanColumnProps = {
  title: string;
  count: number;
  children?: ReactNode;
  emptyMessage: string;
  onAdd?: () => void;
  addLabel?: string;
  surface?: UiSurface;
  className?: string;
  classNames?: Partial<
    Record<'header' | 'titleGroup' | 'title' | 'count' | 'body' | 'empty' | 'addButton', string>
  >;
  headerActions?: ReactNode;
  indicator?: ReactNode;
};
export function KanbanColumn({
  title,
  count,
  children,
  emptyMessage,
  onAdd,
  addLabel = 'Add task',
  surface = 'solid',
  className,
  classNames = {},
  headerActions,
  indicator,
}: KanbanColumnProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'min-w-0 space-y-3 rounded-card p-3',
        surface === 'glass' ? glassPanelClass : 'border border-border bg-surface-2',
        className,
      )}
    >
      <header className={cn('flex items-center justify-between gap-2', classNames.header)}>
        {headerActions ? (
          <>
            <div className={cn('flex min-w-0 items-center gap-2', classNames.titleGroup)}>
              {indicator}
              <h3 id={titleId} className={cn('text-sm font-semibold text-text', classNames.title)}>
                {title}
              </h3>
              <Badge className={classNames.count}>{count}</Badge>
            </div>
            {headerActions}
          </>
        ) : (
          <>
            <h3 id={titleId} className={cn('text-sm font-semibold text-text', classNames.title)}>
              {indicator}
              {title}
            </h3>
            <Badge className={classNames.count}>{count}</Badge>
          </>
        )}
      </header>
      {count ? (
        <div className={cn('space-y-3', classNames.body)}>{children}</div>
      ) : (
        <p className={cn('py-6 text-sm text-text-muted', classNames.empty)}>{emptyMessage}</p>
      )}
      {onAdd ? (
        <Button
          variant="ghost"
          size="sm"
          surface={surface}
          onClick={onAdd}
          className={cn('w-full', classNames.addButton)}
        >
          {addLabel}
        </Button>
      ) : null}
    </section>
  );
}
