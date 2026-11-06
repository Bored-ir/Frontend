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
      <header className="flex items-center justify-between gap-2">
        {headerActions ? (
          <>
            <div className="flex min-w-0 items-center gap-2">
              {indicator}
              <h3 id={titleId} className="text-sm font-semibold text-text">
                {title}
              </h3>
              <Badge>{count}</Badge>
            </div>
            {headerActions}
          </>
        ) : (
          <>
            <h3 id={titleId} className="text-sm font-semibold text-text">
              {indicator}
              {title}
            </h3>
            <Badge>{count}</Badge>
          </>
        )}
      </header>
      {count ? (
        <div className="space-y-3">{children}</div>
      ) : (
        <p className="py-6 text-sm text-text-muted">{emptyMessage}</p>
      )}
      {onAdd ? (
        <Button variant="ghost" size="sm" surface={surface} onClick={onAdd} className="w-full">
          {addLabel}
        </Button>
      ) : null}
    </section>
  );
}
