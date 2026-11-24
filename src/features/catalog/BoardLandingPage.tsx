import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { privateKey, useSession } from '../../shared/api/session';
import { tr, formatTimestamp, type Language } from '../../shared/config/locale';
import { cn } from '../../shared/lib/cn';
import { EntityAccentIcon } from '../../shared/ui/entity-icons/EntityAccentIcon';
import { glassPanelClass } from '../../shared/ui/glass';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { Badge } from '../../shared/ui/primitives/Badge';
import { ArrowRightIcon } from '../../shared/ui/primitives/icons';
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
        surface="glass"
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
    <div className="max-w-3xl space-y-4">
      <AppLink
        className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-primary-foreground hover:underline focus-visible:outline-none focus-visible:shadow-focus"
        href={`/workspaces/${board.workspaceId}`}
      >
        <ArrowRightIcon className="size-4 rotate-180 rtl:rotate-0" />
        {copy('Back to workspace', 'بازگشت به فضای کاری')}
      </AppLink>
      <section className={cn('space-y-4 rounded-lg p-4 sm:p-5', glassPanelClass)}>
        <header className="flex items-start gap-3">
          <EntityAccentIcon iconId={board.iconId ?? 1} />
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-semibold leading-tight tracking-tight wrap-anywhere sm:text-[32px]">
              <bdi>{board.name}</bdi>
            </h1>
            <p className="mt-1 text-sm wrap-anywhere text-text-muted">
              <bdi>{board.description || copy('No description', 'بدون توضیحات')}</bdi>
            </p>
          </div>
          <FavoriteButton id={id} name={board.name} language={language} />
        </header>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-glass-border pt-3">
          <Badge>
            {board.isArchived ? copy('Archived', 'بایگانی‌شده') : copy('Active', 'فعال')}
          </Badge>
          <span className="text-sm">
            {copy('Current sprint', 'اسپرینت جاری')}: <bdi>{board.currentSprint}</bdi>
          </span>
          <time className="text-xs text-text-muted sm:ms-auto" dateTime={board.updatedAt}>
            {copy('Updated', 'به‌روزرسانی')}: {formatTimestamp(board.updatedAt, language)}
          </time>
        </div>
        <FavoritesNotice language={language} />
      </section>
      <p
        className={cn(
          'rounded-lg p-4 text-sm leading-relaxed text-text-muted sm:p-5',
          glassPanelClass,
        )}
      >
        {copy(
          'Open this board’s workspace to view progress and recent activity.',
          'برای مشاهدهٔ پیشرفت و فعالیت‌های اخیر، فضای کاری این برد را باز کنید.',
        )}
      </p>
    </div>
  );
}
