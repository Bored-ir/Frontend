import type { ReactNode } from 'react';
import { ApiHttpError } from '../../../shared/api/http';
import { tr, type Language } from '../../../shared/config/locale';
import { InlineAlert } from '../../../shared/ui/feedback/InlineAlert';
import { Button } from '../../../shared/ui/primitives/Button';
export function CatalogState({
  language,
  pending,
  error,
  onRetry,
}: {
  language: Language;
  pending?: boolean;
  error?: Error | null;
  onRetry?: () => void;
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
        announcement="assertive"
        action={
          onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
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
          className="h-16 rounded-lg border border-border bg-surface motion-safe:animate-pulse"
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
    <div className="flex min-h-72 flex-col items-center justify-center gap-4 px-5 py-12 text-center">
      {icon}
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="max-w-sm text-sm text-text-muted">{children}</div>
      {action}
    </div>
  );
}
