import { ApiError } from '../../api/http';
import { tr, type Language } from '../../config/locale';
import { Button } from '../primitives/Button';

function sprintRequestMessage(error: unknown, language: Language) {
  if (error instanceof ApiError && error.kind === 'invalid-response')
    return tr(
      language,
      'The server returned unexpected data.',
      'دادهٔ دریافتی از سرور نامعتبر است.',
    );
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return tr(
          language,
          'Check the submitted values and try again.',
          'مقادیر واردشده را بررسی کنید و دوباره تلاش کنید.',
        );
      case 401:
        return tr(language, 'Sign in again to continue.', 'برای ادامه دوباره وارد شوید.');
      case 403:
        return tr(
          language,
          'You don’t have permission for this action.',
          'اجازهٔ انجام این کار را ندارید.',
        );
      case 404:
        return tr(language, 'This resource is unavailable.', 'این مورد در دسترس نیست.');
    }
  }
  return tr(
    language,
    'The request failed. Please try again.',
    'درخواست ناموفق بود. دوباره تلاش کنید.',
  );
}

export function SprintRequestError({
  error,
  language,
  onRetry,
  message,
  prefix,
}: {
  error: unknown;
  language: Language;
  onRetry?: () => void;
  message?: string;
  prefix?: string;
}) {
  if (!error && !message) return null;
  return (
    <div className="my-2 flex flex-wrap items-center gap-2" role="alert">
      <p className="text-sm text-danger-foreground">
        {prefix && <>{prefix} </>}
        {message ?? sprintRequestMessage(error, language)}
      </p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          {tr(language, 'Retry', 'تلاش دوباره')}
        </Button>
      )}
    </div>
  );
}
