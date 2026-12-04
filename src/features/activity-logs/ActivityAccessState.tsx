import { tr, type Language } from '../../shared/config/locale';
import { Button } from '../../shared/ui/primitives/Button';

export function ActivityAccessState({
  locale,
  pending,
  error,
  onRetry,
}: {
  locale: Language;
  pending: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto max-w-5xl space-y-3 p-6">
      <h1 className="text-xl font-semibold">{tr(locale, 'Activity Logs', 'گزارش فعالیت‌ها')}</h1>
      <p className="text-sm text-text-muted" role={pending ? 'status' : 'alert'}>
        {pending
          ? tr(locale, 'Checking board access…', 'در حال بررسی دسترسی برد…')
          : error
            ? tr(locale, 'Board access could not be confirmed.', 'تأیید دسترسی برد انجام نشد.')
            : tr(
                locale,
                'Activity logs require board owner or admin access.',
                'مشاهدهٔ گزارش فعالیت‌ها به دسترسی مالک یا مدیر برد نیاز دارد.',
              )}
      </p>
      {error && (
        <Button variant="outline" surface="glass" onClick={onRetry}>
          {tr(locale, 'Retry', 'تلاش دوباره')}
        </Button>
      )}
    </div>
  );
}
