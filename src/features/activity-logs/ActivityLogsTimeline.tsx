import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { Language } from '../../shared/config/locale';
import { ActivityLogsPage } from './ActivityLogsPage';
import type { TimelineEntry } from './activity-presentation';

type TimelinePage = { count: number; results: TimelineEntry[] };

export function ActivityLogsTimeline({
  queryKey,
  boardName,
  locale,
  pageSize,
  loadPage,
}: {
  queryKey: QueryKey;
  boardName: string;
  locale: Language;
  pageSize: number;
  loadPage: (limit: number, offset: number, signal: AbortSignal) => Promise<TimelinePage>;
}) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ signal, pageParam }) => loadPage(pageSize, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      // The API offset counts rows, including overlaps when newer records arrive mid-pagination.
      const loaded = pages.reduce((count, page) => count + page.results.length, 0);
      return last.results.length > 0 && loaded < last.count ? loaded : undefined;
    },
    retry: false,
  });

  const entries = useMemo(() => {
    const unique = new Map<number, TimelineEntry>();
    for (const page of query.data?.pages ?? []) {
      for (const entry of page.results) {
        if (!unique.has(entry.id)) unique.set(entry.id, entry);
      }
    }
    return Array.from(unique.values());
  }, [query.data]);

  function loadMore() {
    if (!query.isFetching && query.hasNextPage) void query.fetchNextPage({ cancelRefetch: false });
  }

  return (
    <ActivityLogsPage
      locale={locale}
      boardName={boardName}
      entries={entries}
      loading={query.isPending}
      loadingMore={query.isFetchingNextPage}
      busy={query.isFetching}
      error={query.isError}
      hasMore={query.hasNextPage}
      onLoadMore={loadMore}
      onRetry={() => {
        if (query.isFetchNextPageError) loadMore();
        else if (!query.isFetching) void query.refetch();
      }}
    />
  );
}
