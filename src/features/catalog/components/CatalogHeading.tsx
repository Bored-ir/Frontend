import type { ReactNode } from 'react';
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
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {count !== undefined && (
            <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-xs text-text-muted">
              {count}
            </span>
          )}
        </div>
        <div className="mt-1.5 text-sm text-text-muted">{description}</div>
      </div>
      {action}
    </header>
  );
}
