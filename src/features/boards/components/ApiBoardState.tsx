import { ApiError } from '../../../shared/api/http';
import { Button } from '../../../shared/ui/primitives/Button';
import type { BoardLocale } from '../types/board-types';

export function ApiBoardState({
  error,
  message,
  loading,
  authenticationRequired,
  onRetry,
  locale,
}: {
  error?: unknown;
  message?: string | undefined;
  loading?: boolean | undefined;
  authenticationRequired?: boolean;
  onRetry?: () => void;
  locale: BoardLocale;
}) {
  const status = error instanceof ApiError ? error.status : 0;
  const en =
    authenticationRequired || status === 401
      ? 'Authentication required. Log in to view your boards.'
      : status === 403
        ? 'You do not have permission for this action.'
        : status === 404
          ? 'Board not found or access denied.'
          : loading
            ? 'Loading board…'
            : error instanceof Error
              ? error.message
              : 'The board could not be loaded.';
  const fa =
    authenticationRequired || status === 401
      ? 'برای مشاهدهٔ برد، ورود به حساب لازم است.'
      : status === 403
        ? 'اجازهٔ انجام این کار را ندارید.'
        : status === 404
          ? 'برد پیدا نشد یا دسترسی ندارید.'
          : loading
            ? 'در حال بارگذاری برد…'
            : 'دریافت یا ذخیرهٔ اطلاعات انجام نشد. دوباره تلاش کنید.';
  return (
    <div
      className="p-4 text-text"
      role={loading ? 'status' : 'alert'}
      lang={locale}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      <p>{message ?? (locale === 'fa' ? fa : en)}</p>
      {(authenticationRequired || status === 401) && (
        <a className="inline-block py-2 text-primary underline" href="/login">
          {locale === 'fa' ? 'ورود به حساب' : 'Log in'}
        </a>
      )}
      {!loading && !authenticationRequired && status !== 401 && onRetry && (
        <Button onClick={onRetry}>{locale === 'fa' ? 'تلاش دوباره' : 'Retry'}</Button>
      )}
    </div>
  );
}
