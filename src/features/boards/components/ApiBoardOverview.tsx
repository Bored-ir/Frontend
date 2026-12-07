import type { Ref } from 'react';
import { ApiBoardState } from './ApiBoardState';
import { SprintOverviewFold } from './SprintOverviewFold';
import { ApiSprintSummary } from './ApiSprintSummary';
import type { useSprintBoard } from '../hooks/useSprintBoard';
import type { BoardLocale } from '../types/board-types';

export function ApiBoardOverview({
  api,
  locale,
  summaryRef,
  overviewCollapsed,
}: {
  api: ReturnType<typeof useSprintBoard>;
  locale: BoardLocale;
  summaryRef: Ref<HTMLDivElement>;
  overviewCollapsed: boolean;
}) {
  const fa = locale === 'fa';
  const searchError = api.semanticSearchUnavailable
    ? fa
      ? 'جست‌وجوی معنایی فعلاً در دسترس نیست. دوباره تلاش کنید یا AI را خاموش کنید.'
      : 'Semantic search is temporarily unavailable. Try again or turn off AI.'
    : undefined;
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
      {api.error && (
        <ApiBoardState
          locale={locale}
          error={api.error}
          message={searchError}
          onRetry={api.retry}
        />
      )}
      {api.assignedCards?.isError && (
        <ApiBoardState
          locale={locale}
          error={api.assignedCards.error}
          message={
            fa ? 'بارگذاری کارهای شما انجام نشد.' : 'Your assigned tasks could not be loaded.'
          }
          onRetry={() => {
            void api.assignedCards?.refetch();
          }}
        />
      )}
      {Boolean(api.mutationError) && <ApiBoardState locale={locale} error={api.mutationError} />}
      {api.status.data ? (
        <SprintOverviewFold collapsed={overviewCollapsed} className="sprint-summary-fold">
          <ApiSprintSummary status={api.status.data} locale={locale} mobileRef={summaryRef} />
        </SprintOverviewFold>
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
