import type { ReactNode } from 'react';

import { CalendarIcon } from '../../../shared/ui/primitives/icons';
import { tr, type Language } from '../../../shared/config/locale';
import { homeCopy } from '../../home/lib/home-copy';
import { getGreetingPeriod } from '../../home/lib/get-greeting-period';
import type { Board, HomeAction, Workspace } from '../../home/types/home';
import {
  RecentBoards,
  RecentWorkspaces,
  ShortcutSection,
} from '../../home/components/HomeSections';

export function LandingHomeDashboard({
  language,
  displayName,
  now,
  shortcuts,
  recents,
  afterGreeting,
  afterShortcuts,
  onAction,
  onCreateWorkspace,
  onToggleStar,
}: {
  language: Language;
  displayName?: string;
  now: Date;
  shortcuts?: {
    workspaceCount: number;
    boardCount: number;
    starredCount: number;
  };
  recents?: {
    workspaces: Workspace[];
    boards: Board[];
  };
  afterGreeting?: ReactNode;
  afterShortcuts?: ReactNode;
  onAction: HomeAction;
  onCreateWorkspace: () => void;
  onToggleStar: (boardId: number) => void;
}) {
  const copy = homeCopy[language];
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const date = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(now);

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-[32px]">
          {copy.greetings[getGreetingPeriod(now)]}
          {displayName ? `, ${displayName}` : ''}
        </h2>
        <div
          aria-label={date}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-glass-border bg-glass px-2.5 py-1 text-[13px] text-text shadow-glass backdrop-blur-glass"
        >
          <CalendarIcon className="size-3.5 text-warning-foreground" />
          {date}
        </div>
      </header>
      {afterGreeting}
      {shortcuts && (
        <ShortcutSection
          workspaceCount={shortcuts.workspaceCount}
          boardCount={shortcuts.boardCount}
          starredCount={shortcuts.starredCount}
          onAction={onAction}
          onCreateWorkspace={onCreateWorkspace}
          language={language}
        />
      )}
      {afterShortcuts}
      {recents && (
        <>
          <RecentWorkspaces
            workspaces={recents.workspaces}
            now={now}
            onAction={onAction}
            language={language}
          />
          <RecentBoards
            boards={recents.boards}
            now={now}
            onAction={onAction}
            onToggleStar={onToggleStar}
            language={language}
          />
          {!recents.boards.length && !recents.workspaces.length && (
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
