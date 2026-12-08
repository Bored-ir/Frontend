import type { ReactNode } from 'react';
import { cn } from '../../../shared/lib/cn';
import { glassPanelClass } from '../../../shared/ui/glass';

export function CatalogHeading({
  title,
  action,
  count,
}: {
  title: string;
  action?: ReactNode;
  count?: number | undefined;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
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
      {action}
    </header>
  );
}
