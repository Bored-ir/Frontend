import type { ReactNode } from 'react';
import { ApiHttpError } from '../../../shared/api/http';
import { tr, type Language } from '../../../shared/config/locale';
import { cn } from '../../../shared/lib/cn';
import { InlineAlert } from '../../../shared/ui/feedback/InlineAlert';
import { glassPanelClass, type UiSurface } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';

export function CatalogState({
  language,
  pending,
  error,
  onRetry,
  surface = 'solid',
}: {
  language: Language;
  pending?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  surface?: UiSurface;
}) {
  if (error) {
    const status = error instanceof ApiHttpError ? error.status : null;
    const title =
      status === 403
        ? tr(language, 'Access denied', 'دسترسی مجاز نیست')
        : status === 404
          ? tr(language, 'Not found', 'یافت نشد')
          : status === 401
            ? tr(language, 'Please log in again', 'دوباره وارد شوید')
            : tr(language, 'Unable to load', 'بارگذاری انجام نشد');
    return (
      <InlineAlert
        title={title}
        tone="error"
        surface={surface}
        announcement="assertive"
        action={
          onRetry && (
            <Button variant="outline" size="sm" surface={surface} onClick={onRetry}>
              {tr(language, 'Try again', 'تلاش دوباره')}
            </Button>
          )
        }
      >
        <p>{error.message}</p>
      </InlineAlert>
    );
  }
  if (!pending) return null;
  return (
    <div role="status" className="space-y-3 py-6">
      <span className="text-sm text-text-muted">
        {tr(language, 'Loading…', 'در حال بارگذاری…')}
      </span>
      {[1, 2, 3].map((id) => (
        <div
          key={id}
          aria-hidden="true"
          className={cn(
            'h-16 rounded-lg motion-safe:animate-pulse',
            surface === 'glass' ? glassPanelClass : 'border border-border bg-surface',
          )}
        />
      ))}
    </div>
  );
}
export function EmptyState({
  title,
  children,
  action,
  icon,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex min-h-72 flex-col items-center justify-center gap-4 rounded-lg px-5 py-12 text-center',
        glassPanelClass,
      )}
    >
      {icon}
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="max-w-sm text-sm text-text-muted">{children}</div>}
      {action}
    </div>
  );
}
