import { useEffect, useState } from 'react';
import { CalendarIcon } from '../../shared/ui/primitives/icons';
import { CreateWorkspaceModal } from './components/CreateWorkspaceModal';
import { RecentBoards, RecentWorkspaces, ShortcutSection } from './components/HomeSections';
import { homeMockData } from './api/mock-home-data';
import { homeCopy } from './lib/home-copy';
import { getGreetingPeriod } from './lib/get-greeting-period';
import type { Board, HomeAction, Workspace } from './types/home';
import type { EntityIconId } from './lib/entity-icon-registry';

export type HomePageProps = { onAction?: HomeAction };

function pageDate(now: Date, locale = 'en-US') {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(now);
}

export function HomePage({ onAction }: HomePageProps) {
  const [boards, setBoards] = useState<Board[]>(homeMockData.boards);
  const [workspaces, setWorkspaces] = useState<Workspace[]>(homeMockData.workspaces);
  const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const starredCount = boards.filter((board) => board.starred).length;

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  function act(destination: Parameters<HomeAction>[0]) {
    onAction?.(destination);
  }

  function toggleStar(boardId: string) {
    setBoards((current) =>
      current.map((board) =>
        board.id === boardId ? { ...board, starred: !board.starred } : board,
      ),
    );
  }

  function createWorkspace(values: { name: string; description: string; iconId: EntityIconId }) {
    const workspace: Workspace = {
      id: `workspace-${Date.now()}`,
      name: values.name,
      iconId: values.iconId,
      boardCount: 0,
      lastVisitedAt: new Date().toISOString(),
    };
    setWorkspaces((current) => [workspace, ...current]);
    act({ type: 'create-workspace', ...values });
  }

  return (
    <main className="min-h-dvh w-full bg-bg px-5 py-6 text-text sm:px-6 sm:py-7 lg:px-8 lg:py-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <header className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-[26px]">
              {homeCopy.greetings[getGreetingPeriod(now)]}, {homeMockData.userName}
            </h1>
            <p className="mt-1 text-xs text-text-muted">{homeCopy.subtitle}</p>
          </div>
          <div
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] text-text"
            aria-label={pageDate(now)}
          >
            <CalendarIcon className="size-3.5 text-warning-foreground" />
            {pageDate(now)}
          </div>
        </header>

        <ShortcutSection
          workspaceCount={workspaces.length}
          boardCount={homeMockData.boardCount}
          starredCount={starredCount}
          onAction={act}
          onCreateWorkspace={() => setCreateWorkspaceOpen(true)}
        />
        <RecentWorkspaces workspaces={workspaces} now={now} onAction={act} />
        <RecentBoards boards={boards} now={now} onAction={act} onToggleStar={toggleStar} />
      </div>
      <CreateWorkspaceModal
        open={createWorkspaceOpen}
        onClose={() => setCreateWorkspaceOpen(false)}
        onCreate={createWorkspace}
      />
    </main>
  );
}
