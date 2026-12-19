import { useInfiniteQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { ApiHttpError } from '../../shared/api/http';
import { ActivityAccessState } from './ActivityAccessState';
import { ActivityFilters } from './ActivityFilters';
import { emptyFilters, matchesActivity, type Filters } from './activity-filters';
import { useMemo, useState, useEffect, useLayoutEffect } from 'react';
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
  type View = { filters: Filters; limit: number; scroll: number };
  const [view, setView] = useState(
    () =>
      client.getQueryData<View>(viewKey) ?? { filters: emptyFilters, limit: pageSize, scroll: 0 },
  );
  const { filters, limit } = view;
  const invalid = Boolean(filters.from && filters.to && filters.from > filters.to);
  const filtering = Object.values(filters).some(Boolean);
  function updateView(next: View) {
    client.setQueryData(viewKey, next);
    setView(next);
  }
  const query = useInfiniteQuery({
    queryKey,
    queryFn: async ({ signal, pageParam }) => {
      const page = await loadPage(pageSize, pageParam, signal);
      if (!page.results.length && pageParam < page.count)
        throw new Error('Incomplete activity page');
      return page;
    },
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      // The API offset counts rows, including overlaps when newer records arrive mid-pagination.
      const loaded = pages.reduce((count, page) => count + page.results.length, 0);
      return last.results.length > 0 && loaded < last.count ? loaded : undefined;
    },
    retry: false,
  });

  // The endpoint only accepts limit and offset. Never report a filtered total from a prefix.
  const { hasNextPage, isError, isFetching, fetchNextPage } = query;
  const scanning = filtering && !invalid && hasNextPage;
  useEffect(() => {
    if (scanning && !isError && !isFetching) void fetchNextPage({ cancelRefetch: false });
  }, [scanning, isError, isFetching, fetchNextPage]);

  const loading = query.isPending || (scanning && !isError);
  useLayoutEffect(() => {
    if (loading || isError) return;
    const main = document.getElementById('sprint-workspace');
    if (!main) return;
    const scroller = getComputedStyle(main).overflowY === 'visible' ? window : main;
    if (view.scroll) scroller.scrollTo({ top: view.scroll, behavior: 'instant' });
    function remember() {
      const scroll = scroller instanceof Window ? scroller.scrollY : scroller.scrollTop;
      client.setQueryData(viewKey, { ...view, scroll });
    }
    scroller.addEventListener('scroll', remember);
    return () => scroller.removeEventListener('scroll', remember);
  }, [client, viewKey, view, loading, isError]);

  const entries = useMemo(() => {
    if (invalid || scanning || (isError && filtering)) return [];
    const unique = new Map<number, TimelineEntry>();
    for (const page of query.data?.pages ?? []) {
      for (const entry of page.results) {
        if (!unique.has(entry.id)) unique.set(entry.id, entry);
      }
    }
    const rows = Array.from(unique.values(), (entry) => resolveEntry?.(entry) ?? entry);
    return filtering ? rows.filter((entry) => matchesActivity(entry, filters)) : rows;
  }, [query.data, resolveEntry, filters, filtering, invalid, scanning, isError]);

  function loadMore() {
    if (!query.isFetching && query.hasNextPage) void query.fetchNextPage({ cancelRefetch: false });
  }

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
          onChange={(next) => updateView({ filters: next, limit: pageSize, scroll: 0 })}
        />
      }
      filtered={filtering}
      invalid={invalid}
      entries={filtering ? entries.slice(0, limit) : entries}
      loading={loading}
      loadingMore={!filtering && query.isFetchingNextPage}
      busy={query.isFetching}
      error={query.isError}
      hasMore={filtering ? entries.length > limit : query.hasNextPage}
      onLoadMore={
        filtering ? () => updateView({ ...view, limit: limit + pageSize, scroll: 0 }) : loadMore
      }
      onRetry={() => {
        if (query.isFetchNextPageError) loadMore();
        else if (!query.isFetching) void query.refetch();
      }}
    />
  );
}
