import { useEffect, useState } from 'react';
import { CalendarIcon } from '../../shared/ui/primitives/icons';
import { tr, type Language } from '../../shared/config/locale';
import { RecentBoards, RecentWorkspaces, ShortcutSection } from './components/HomeSections';
import { homeCopy } from './lib/home-copy';
import { getGreetingPeriod } from './lib/get-greeting-period';
import type { HomeAction } from './types/home';
import { useDashboard, useWorkspaces, CatalogState, FavoritesNotice } from '../catalog/catalog';
import { useFavorites } from '../favorites/favorites';
import { useProfile } from '../profile/profile';
import { useRecents } from './api/home-api';
export type HomePageProps = {
  onAction: HomeAction;
  onCreateWorkspace: () => void;
  language: Language;
};
export function HomePage({ onAction, onCreateWorkspace, language }: HomePageProps) {
  const recents = useRecents();
  const dashboard = useDashboard();
  const workspaces = useWorkspaces();
  const profile = useProfile();
  const favorites = useFavorites();
  const [now, setNow] = useState(() => new Date());
  const copy = homeCopy[language];
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const date = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(now);
  const accessible = dashboard.data?.groups.flatMap((group) => group.boards);
  const boards = recents.data?.recent_boards.map((board) => ({
    id: board.id,
    name: board.name,
    iconId: board.icon_id,
    workspaceId: board.workspace_id,
    workspaceName: workspaces.data?.find((workspace) => workspace.id === board.workspace_id)?.name,
    starred: favorites.ids.includes(board.id),
    lastVisitedAt: board.visited_at,
    isArchived: board.is_archived,
  }));
  const recentWorkspaces = recents.data?.recent_workspaces.map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    iconId: workspace.icon_id,
    boardCount: workspaces.data?.find((item) => item.id === workspace.id)?.boardCount,
    lastVisitedAt: workspace.visited_at,
  }));
  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-[32px]">
            {copy.greetings[getGreetingPeriod(now)]}
            {profile.data ? `, ${profile.data.display_name || profile.data.user_display_name}` : ''}
          </h1>
          <p className="mt-1 text-sm text-text-muted">{copy.subtitle}</p>
        </div>
        <div
          aria-label={date}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-glass-border bg-glass px-2.5 py-1 text-[13px] text-text shadow-glass backdrop-blur-glass"
        >
          <CalendarIcon className="size-3.5 text-warning-foreground" />
          {date}
        </div>
      </header>
      <CatalogState
        language={language}
        pending={workspaces.isPending || dashboard.isPending}
        error={workspaces.error || dashboard.error}
        onRetry={() => {
          void workspaces.refetch();
          void dashboard.refetch();
        }}
      />
      {workspaces.data && dashboard.data && !workspaces.error && !dashboard.error && (
        <ShortcutSection
          workspaceCount={workspaces.data.length}
          boardCount={dashboard.data.totalBoardCount}
          starredCount={accessible?.filter((board) => favorites.ids.includes(board.id)).length ?? 0}
          onAction={onAction}
          onCreateWorkspace={onCreateWorkspace}
          language={language}
        />
      )}
      <div className="mt-3">
        <FavoritesNotice language={language} />
      </div>
      <CatalogState
        language={language}
        pending={recents.isPending}
        error={recents.error}
        onRetry={() => {
          void recents.refetch();
        }}
      />
      {!recents.error && recentWorkspaces && boards && (
        <>
          <RecentWorkspaces
            workspaces={recentWorkspaces}
            now={now}
            onAction={onAction}
            language={language}
          />
          <RecentBoards
            boards={boards}
            now={now}
            onAction={onAction}
            onToggleStar={favorites.toggle}
            language={language}
          />
          {!boards.length && !recentWorkspaces.length && (
            <p className="mt-5 text-sm text-text-muted">
              {tr(
                language,
                'Open a workspace or board to see it here.',
                'برای نمایش موارد اخیر، یک فضای کاری یا برد باز کنید.',
              )}
            </p>
          )}
        </>
      )}
    </>
  );
}
