import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { privateKey, useSession } from '../../shared/api/session';
import { tr, formatTimestamp, type Language } from '../../shared/config/locale';
import { EntityAccentIcon } from '../../shared/ui/entity-icons/EntityAccentIcon';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { Badge } from '../../shared/ui/primitives/Badge';
import { catalogApi } from './api/catalog-api';
import { CatalogState } from './components/CatalogState';
import { FavoriteButton, FavoritesNotice } from './components/FavoriteButton';
export function BoardLandingPage({ id, language }: { id: number; language: Language }) {
  const session = useSession();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: [...privateKey(session.revision), 'board', id],
    queryFn: ({ signal }) => catalogApi.board(id, signal),
    staleTime: 0,
  });
  useEffect(() => {
    if (query.dataUpdatedAt)
      void client.invalidateQueries({ queryKey: [...privateKey(session.revision), 'recents'] });
  }, [client, session.revision, query.dataUpdatedAt]);
  if (!query.data || query.error)
    return (
      <CatalogState
        language={language}
        pending={query.isPending}
        error={query.error}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  const board = query.data;
  const copy = (en: string, fa: string) => tr(language, en, fa);
  return (
    <div className="max-w-3xl space-y-6">
      <AppLink
        className="text-sm text-primary-foreground hover:underline"
        href={`/workspaces/${board.workspaceId}`}
      >
        ← {copy('Back to workspace', 'بازگشت به فضای کاری')}
      </AppLink>
      <header className="flex items-start gap-3">
        <EntityAccentIcon iconId={board.iconId ?? 1} />
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-2xl font-semibold">
            <bdi>{board.name}</bdi>
          </h1>
          <p className="mt-2 break-words text-sm text-text-muted">
            {board.description || copy('No description', 'بدون توضیحات')}
          </p>
        </div>
        <FavoriteButton id={id} name={board.name} language={language} />
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Badge>{board.isArchived ? copy('Archived', 'بایگانی‌شده') : copy('Active', 'فعال')}</Badge>
        <span className="text-sm">
          {copy('Current sprint', 'اسپرینت جاری')}: <bdi>{board.currentSprint}</bdi>
        </span>
      </div>
      <FavoritesNotice language={language} />
      <p className="rounded-lg border border-border bg-surface p-5 text-sm leading-relaxed text-text-muted">
        {copy(
          'Open this board’s workspace to view progress and recent activity.',
          'برای مشاهدهٔ پیشرفت و فعالیت‌های اخیر، فضای کاری این برد را باز کنید.',
        )}
      </p>
      <time className="text-xs text-text-muted" dateTime={board.updatedAt}>
        {copy('Updated', 'به‌روزرسانی')}: {formatTimestamp(board.updatedAt, language)}
      </time>
    </div>
  );
}
