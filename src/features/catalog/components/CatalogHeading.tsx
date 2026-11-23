import type { ReactNode } from 'react';
import { cn } from '../../../shared/lib/cn';
import { glassPanelClass } from '../../../shared/ui/glass';

export function CatalogHeading({
  title,
  description,
  action,
  count,
}: {
  title: string;
  description: ReactNode;
  action?: ReactNode;
  count?: number | undefined;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-[32px]">
            {title}
          </h1>
          {count !== undefined && (
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-xs text-text-muted',
                glassPanelClass,
              )}
            >
              {count}
            </span>
          )}
        </div>
        <div className="mt-1 text-sm text-text-muted">{description}</div>
      </div>
      {action}
    </header>
  );
}
