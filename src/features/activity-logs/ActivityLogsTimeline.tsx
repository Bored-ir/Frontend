import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { ApiHttpError } from '../../shared/api/http';
import { ActivityAccessState } from './ActivityAccessState';
import { ActivityFilters } from './ActivityFilters';
import { emptyFilters, matchesActivity, type Filters } from './activity-filters';
import { useState, useLayoutEffect } from 'react';
import type { Language } from '../../shared/config/locale';
import { ActivityLogsPage } from './ActivityLogsPage';
import type { TimelineEntry } from './activity-presentation';

type TimelinePage = { count: number; results: TimelineEntry[] };

export function ActivityLogsTimeline({
  queryKey,
  boardName,
  boardHref,
  resolveEntry,
  locale,
  pageSize,
  loadPage,
}: {
  queryKey: QueryKey;
  boardName: string;
  boardHref?: string;
  resolveEntry?: (entry: TimelineEntry) => TimelineEntry;
  locale: Language;
  pageSize: number;
  loadPage: (limit: number, offset: number, signal: AbortSignal) => Promise<TimelinePage>;
}) {
  const client = useQueryClient();
  const [viewKey] = useState(() => [...queryKey, 'view']);
  type View = { filters: Filters; page: number; scroll: number | 'end' };
  const [view, setView] = useState(
    () => client.getQueryData<View>(viewKey) ?? { filters: emptyFilters, page: 1, scroll: 0 },
  );
  const { filters } = view;
  const perPage = Math.min(pageSize, 10);
  const invalid = Boolean(filters.from && filters.to && filters.from > filters.to);
  const filtering = Object.values(filters).some(Boolean);
  function updateView(next: View) {
    client.setQueryData(viewKey, next);
    setView(next);
  }
  async function readBatch(offset: number, signal: AbortSignal, scan = false) {
    const results: TimelineEntry[] = [];
    let count: number;
    do {
      const next = offset + results.length;
      const response = await loadPage(pageSize, next, signal);
      count = response.count;
      if (!response.results.length && next < count) throw new Error('Incomplete activity page');
      results.push(...response.results);
    } while (offset + results.length < count && (scan || results.length < pageSize));
    return { results, count };
  }

  const first = useQuery({
    queryKey: [...queryKey, 0],
    queryFn: ({ signal }) => readBatch(0, signal),
    retry: false,
  });
  const total = first.data?.count ?? 0;
  // An unfiltered jump can skip batches. Filters need every record before pagination.
  const start = Math.min((view.page - 1) * perPage, total - 1);
  const offset = filtering ? pageSize : Math.floor(start / pageSize) * pageSize;
  const more = !invalid && !first.isError && offset < total && offset > 0;
  const batch = useQuery({
    queryKey: [...queryKey, filtering ? 'filtered' : offset, first.dataUpdatedAt],
    enabled: more,
    queryFn: ({ signal }) => readBatch(offset, signal, filtering),
    retry: false,
  });
  const query = more ? batch : first;
  const { isError, isFetching, isPending: loading } = query;
  const unique = new Map(first.data?.results.map((entry) => [entry.id, entry]));
  const initialSize = unique.size;
  if (more) {
    for (const entry of batch.data?.results ?? []) {
      if (!unique.has(entry.id)) unique.set(entry.id, entry);
    }
  }
  const showBatch = more && !filtering && batch.data;
  const rows = Array.from(unique.values()).slice(showBatch ? initialSize : 0);
  const entries =
    invalid || (filtering && (loading || isError))
      ? []
      : rows
          .map((entry) => resolveEntry?.(entry) ?? entry)
          .filter((entry) => !filtering || matchesActivity(entry, filters))
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id);
  const count = filtering ? entries.length : (query.data?.count ?? total);
  const last = Math.max(1, Math.ceil(count / perPage));
  const page = Math.min(view.page, last);
  const localStart = (page - 1) * perPage - (filtering ? 0 : offset);

  useLayoutEffect(() => {
    if (loading || isError) return;
    const main = document.getElementById('sprint-workspace');
    if (!main) return;
    const container =
      getComputedStyle(main).overflowY === 'visible' ? document.documentElement : main;
    const scroller = container === main ? main : window;
    if (view.scroll)
      container.scrollTop = view.scroll === 'end' ? container.scrollHeight : view.scroll;
    function remember() {
      client.setQueryData(viewKey, { ...view, scroll: container.scrollTop });
    }
    scroller.addEventListener('scroll', remember);
    return () => scroller.removeEventListener('scroll', remember);
  }, [client, viewKey, view, loading, isError]);

  if (query.error instanceof ApiHttpError && [401, 403, 404].includes(query.error.status)) {
    return (
      <ActivityAccessState
        locale={locale}
        pending={false}
        error={query.error.status !== 403}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <ActivityLogsPage
      locale={locale}
      boardName={boardName}
      boardHref={boardHref}
      filters={
        <ActivityFilters
          locale={locale}
          value={filters}
          invalid={invalid}
          onChange={(next) => updateView({ filters: next, page: 1, scroll: 0 })}
        />
      }
      filtered={filtering}
      invalid={invalid}
      entries={entries.slice(localStart, localStart + perPage)}
      loading={loading}
      busy={isFetching}
      error={isError}
      page={page}
      last={last}
      onPageChange={(next) => updateView({ ...view, page: next, scroll: next < page ? 'end' : 0 })}
      onRetry={() => void query.refetch()}
    />
  );
}
