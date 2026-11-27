import type { Ref } from 'react';
import { ApiBoardState } from './ApiBoardState';
import { ApiSprintSummary } from './ApiSprintSummary';
import type { useSprintBoard } from '../hooks/useSprintBoard';
import type { BoardLocale } from '../types/board-types';

export function ApiBoardOverview({
  api,
  locale,
  summaryRef,
}: {
  api: ReturnType<typeof useSprintBoard>;
  locale: BoardLocale;
  summaryRef: Ref<HTMLDivElement>;
}) {
  const fa = locale === 'fa';
  return (
    <>
      {api.workspace.error && (
        <p role="status">
          {fa
            ? 'جزئیات فضای کاری در دسترس نیست؛ شناسهٔ واقعی نمایش داده شده است.'
            : 'Workspace details are unavailable; its actual ID is shown.'}
        </p>
      )}
      {api.showingPreviousResults && (
        <p role="status">
          {fa
            ? 'آخرین نتایج موجود نمایش داده می‌شوند؛ به‌روزرسانی انجام نشد.'
            : 'Showing the last available results; refreshing failed.'}
        </p>
      )}
      {api.fetching && <p role="status">{fa ? 'در حال به‌روزرسانی…' : 'Refreshing…'}</p>}
      {api.error && <ApiBoardState locale={locale} error={api.error} onRetry={api.retry} />}
      {Boolean(api.mutationError) && <ApiBoardState locale={locale} error={api.mutationError} />}
      {api.status.data ? (
        <ApiSprintSummary status={api.status.data} locale={locale} mobileRef={summaryRef} />
      ) : (
        <ApiBoardState
          locale={locale}
          loading={api.status.isPending}
          error={api.status.error}
          onRetry={() => {
            void api.status.refetch();
          }}
        />
      )}
      {api.options.error && (
        <ApiBoardState
          locale={locale}
          error={api.options.error}
          onRetry={() => {
            void api.options.refetch();
          }}
        />
      )}
    </>
  );
}
