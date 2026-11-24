import type { Ref } from 'react';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { ApiBoardState } from './ApiBoardState';
import { ApiSprintSummary } from './ApiSprintSummary';
import type { useSprintBoard } from '../hooks/useSprintBoard';
import type { BoardFilterState } from '../hooks/useBoardFilters';
import type { BoardLocale } from '../types/board-types';

export function ApiBoardOverview({
  api,
  filters,
  locale,
  summaryRef,
}: {
  api: ReturnType<typeof useSprintBoard>;
  filters: BoardFilterState;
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
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          surface="glass"
          label={fa ? 'دسته‌بندی' : 'Category'}
          value={filters.category}
          disabled={!api.options.data?.categories}
          onValueChange={filters.setCategory}
          options={[
            { value: '', label: fa ? 'همه' : 'All' },
            ...(api.options.data?.categories?.map((c) => ({ value: c, label: c })) ?? []),
          ]}
        />
        {api.options.data && !api.options.data.categories && (
          <p className="text-sm text-text-muted">
            {fa ? 'فیلتر دسته‌بندی در دسترس نیست.' : 'Category filtering is unavailable.'}
          </p>
        )}
        <SelectField
          surface="glass"
          label={fa ? 'امتیاز' : 'Story points'}
          value={filters.storyPoint === null ? '' : String(filters.storyPoint)}
          disabled={!api.options.data}
          onValueChange={(value) => filters.setStoryPoint(value === '' ? null : Number(value))}
          options={[
            { value: '', label: fa ? 'همه' : 'All' },
            ...(api.options.data?.story_points.map((p) => ({
              value: String(p),
              label: String(p),
            })) ?? []),
          ]}
        />
        {api.options.error && (
          <ApiBoardState
            locale={locale}
            error={api.options.error}
            onRetry={() => {
              void api.options.refetch();
            }}
          />
        )}
      </div>
    </>
  );
}
