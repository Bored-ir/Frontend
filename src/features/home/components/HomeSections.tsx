import { Badge } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { ArrowRightIcon } from '../../../shared/ui/primitives/icons';
import { homeCopy, type HomeLanguage } from '../lib/home-copy';
import { formatRelativeTime } from '../../../shared/lib/format-relative-time';
import type { Board, HomeAction, Workspace } from '../types/home';
import { BoardsGridIcon, HomeGlyph, HomeIcon } from './HomeDashboardIcon';
import { EntityAccentIcon } from '../../../shared/ui/entity-icons/EntityAccentIcon';
export function ShortcutSection({
  workspaceCount,
  boardCount,
  starredCount,
  onAction,
  onCreateWorkspace,
  language,
}: {
  workspaceCount: number;
  boardCount: number;
  starredCount: number;
  onAction: HomeAction;
  onCreateWorkspace: () => void;
  language: HomeLanguage;
}) {
  const copy = homeCopy[language];
  return (
    <section aria-label={copy.shortcuts} className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Shortcut
        title={copy.allWorkspaces}
        description={copy.browseWorkspaces}
        count={`${workspaceCount} ${copy.workspaces}`}
        icon="folder"
        onClick={() => onAction({ type: 'workspaces' })}
      />
      <Shortcut
        title={copy.myBoards}
        description={copy.browseBoards}
        count={`${boardCount} ${copy.boards}`}
        icon="board"
        onClick={() => onAction({ type: 'boards' })}
      />
      <Shortcut
        title={copy.starredBoards}
        description={copy.browseStarred}
        count={`${starredCount} ${copy.starred}`}
        icon="star"
        onClick={() => onAction({ type: 'starred-boards' })}
      />
      <button
        type="button"
        onClick={onCreateWorkspace}
        className="group flex min-h-[118px] flex-col items-start justify-between rounded-lg border border-glass-border bg-glass p-3 text-start shadow-glass backdrop-blur-glass transition-colors hover:bg-glass-strong focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary text-on-primary">
          <HomeGlyph code="folder" className="size-4 text-on-primary" />
        </span>
        <span>
          <span className="flex items-center gap-1 text-sm font-semibold text-primary-foreground">
            {copy.createWorkspace}
            <ArrowRightIcon className="size-3.5" />
          </span>
          <span className="mt-1 block text-xs text-text-muted">
            {copy.createWorkspaceDescription}
          </span>
        </span>
      </button>
    </section>
  );
}
export function RecentWorkspaces({
  workspaces,
  now,
  onAction,
  language,
}: {
  workspaces: Workspace[];
  now: Date;
  onAction: HomeAction;
  language: HomeLanguage;
}) {
  const copy = homeCopy[language];
  return (
    <section className="mt-6" aria-labelledby="recent-workspaces-heading">
      <SectionHeading
        id="recent-workspaces-heading"
        title={copy.recentWorkspaces}
        subtitle={copy.recentWorkspacesSubtitle}
        action={copy.viewAll}
        onAction={() => onAction({ type: 'workspaces' })}
      />
      <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {workspaces.map((workspace) => (
          <article
            key={workspace.id}
            className="group min-w-0 rounded-lg border border-glass-border bg-glass p-3 shadow-glass backdrop-blur-glass transition-colors hover:bg-glass-strong"
          >
            <EntityAccentIcon iconId={workspace.iconId} />
            <button
              type="button"
              onClick={() => onAction({ type: 'workspace', workspaceId: workspace.id })}
              className="mt-3 block w-full min-w-0 text-start focus-visible:outline-none focus-visible:shadow-focus"
            >
              <span className="block truncate text-sm font-semibold">
                <bdi>{workspace.name}</bdi>
              </span>
              <span className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                {workspace.boardCount !== undefined && (
                  <span className="inline-flex shrink-0 items-center gap-1">
                    <BoardsGridIcon className="size-3.5 shrink-0" />
                    {workspace.boardCount} {copy.boards}
                  </span>
                )}
                <span>
                  {copy.opened}{' '}
                  {formatRelativeTime(
                    workspace.lastVisitedAt,
                    now,
                    language === 'fa' ? 'fa-IR' : 'en-US',
                  )}
                </span>
              </span>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
export function RecentBoards({
  boards,
  now,
  onAction,
  onToggleStar,
  language,
}: {
  boards: Board[];
  now: Date;
  onAction: HomeAction;
  onToggleStar: (id: number) => void;
  language: HomeLanguage;
}) {
  const copy = homeCopy[language];
  return (
    <section className="mt-6" aria-labelledby="recent-boards-heading">
      <SectionHeading
        id="recent-boards-heading"
        title={copy.recentlyViewedBoards}
        subtitle={copy.recentlyViewedBoardsSubtitle}
        action={copy.viewAllBoards}
        onAction={() => onAction({ type: 'boards' })}
      />
      <div className="mt-3 overflow-hidden rounded-lg border border-glass-border bg-glass shadow-glass backdrop-blur-glass">
        {boards.map((board, index) => (
          <div
            key={board.id}
            className={`flex min-h-[47px] flex-wrap items-center gap-2 px-3 py-2 transition-colors hover:bg-glass-strong sm:gap-3 sm:px-4 ${index ? 'border-t border-glass-border' : ''}`}
          >
            <EntityAccentIcon iconId={board.iconId} size="row" />
            <button
              type="button"
              onClick={() =>
                onAction({ type: 'board', boardId: board.id, workspaceId: board.workspaceId })
              }
              className="min-w-0 flex-1 truncate text-start text-sm font-medium focus-visible:outline-none focus-visible:shadow-focus"
            >
              <bdi>{board.name}</bdi>
              {board.isArchived ? (language === 'fa' ? ' · بایگانی‌شده' : ' · Archived') : ''}
            </button>
            {board.workspaceName && (
              <Badge className="hidden max-w-44 truncate text-xs sm:inline-flex">
                {board.workspaceName}
              </Badge>
            )}
            <span className="shrink-0 text-end text-xs text-text-muted">
              {formatRelativeTime(board.lastVisitedAt, now, language === 'fa' ? 'fa-IR' : 'en-US')}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`${board.starred ? copy.unstar : copy.star}: ${board.name}`}
              aria-pressed={board.starred}
              onClick={() => onToggleStar(board.id)}
              className={board.starred ? 'text-warning-foreground' : 'text-text-muted'}
            >
              <HomeGlyph code="star" className="size-4" filled={board.starred} />
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
function Shortcut({
  title,
  description,
  count,
  icon,
  onClick,
}: {
  title: string;
  description: string;
  count: string;
  icon: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[118px] flex-col items-start justify-between rounded-lg border border-glass-border bg-glass p-3 text-start shadow-glass backdrop-blur-glass transition-colors hover:bg-glass-strong focus-visible:outline-none focus-visible:shadow-focus"
    >
      <span className="flex w-full items-start justify-between gap-2">
        <HomeIcon
          code={icon}
          className="size-7 shrink-0 rounded-md border border-glass-border bg-glass"
        />
        <Badge className="h-auto min-h-5 max-w-full rounded-full px-2 text-[11px]">{count}</Badge>
      </span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-1 block text-xs text-text-muted">{description}</span>
      </span>
    </button>
  );
}
function SectionHeading({
  id,
  title,
  subtitle,
  action,
  onAction,
}: {
  id: string;
  title: string;
  subtitle: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id={id} className="text-lg font-semibold leading-tight">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="shrink-0 text-xs font-medium text-primary-foreground hover:underline focus-visible:outline-none focus-visible:shadow-focus"
      >
        {action} ›
      </button>
    </div>
  );
}
