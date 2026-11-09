import { Badge } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { ArrowRightIcon, MoreIcon } from '../../../shared/ui/primitives/icons';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { homeCopy } from '../lib/home-copy';
import { formatRelativeTime } from '../lib/format-relative-time';
import type { Board, HomeAction, Workspace } from '../types/home';
import { BoardsGridIcon, HomeGlyph, HomeIcon } from './HomeDashboardIcon';
import { EntityAccentIcon } from './EntityAccentIcon';

export function ShortcutSection({
  workspaceCount,
  boardCount,
  starredCount,
  onAction,
  onCreateWorkspace,
}: {
  workspaceCount: number;
  boardCount: number;
  starredCount: number;
  onAction: HomeAction;
  onCreateWorkspace: () => void;
}) {
  return (
    <section
      aria-label="Shortcuts"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <Shortcut
        title={homeCopy.allWorkspaces}
        description={homeCopy.browseWorkspaces}
        count={`${workspaceCount} Workspaces`}
        icon="folder"
        onClick={() => onAction({ type: 'workspaces' })}
      />
      <Shortcut
        title={homeCopy.myBoards}
        description={homeCopy.browseBoards}
        count={`${boardCount} Boards`}
        icon="board"
        onClick={() => onAction({ type: 'boards' })}
      />
      <Shortcut
        title={homeCopy.starredBoards}
        description={homeCopy.browseStarred}
        count={`${starredCount} Starred`}
        icon="star"
        onClick={() => onAction({ type: 'starred-boards' })}
      />
      <button
        type="button"
        onClick={onCreateWorkspace}
        className="group flex min-h-[118px] flex-col items-start justify-between rounded-lg border border-primary/60 bg-surface p-3 text-start shadow-sm transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary text-on-primary">
          <HomeGlyph code="folder" className="size-4 text-on-primary" />
        </span>
        <span>
          <span className="flex items-center gap-1 text-xs font-semibold text-primary">
            {homeCopy.createWorkspace}
            <ArrowRightIcon className="size-3.5" />
          </span>
          <span className="mt-1 block text-[10px] text-text-muted">
            {homeCopy.createWorkspaceDescription}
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
}: {
  workspaces: Workspace[];
  now: Date;
  onAction: HomeAction;
}) {
  return (
    <section className="mt-6" aria-labelledby="recent-workspaces-heading">
      <SectionHeading
        id="recent-workspaces-heading"
        title={homeCopy.recentWorkspaces}
        subtitle={homeCopy.recentWorkspacesSubtitle}
        action={homeCopy.viewAll}
        onAction={() => onAction({ type: 'workspaces' })}
      />
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {workspaces.map((workspace) => (
          <article
            key={workspace.id}
            className="group relative min-w-0 rounded-lg border border-border bg-surface p-3 shadow-sm transition-colors hover:bg-surface-2"
          >
            <EntityAccentIcon iconId={workspace.iconId} />
            <div className="absolute end-2 top-2">
              <DropdownMenu
                label={`${homeCopy.workspaceMenu}: ${workspace.name}`}
                trigger={
                  <button
                    type="button"
                    className="rounded p-1 text-text-muted hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <MoreIcon className="size-4" />
                  </button>
                }
                items={[
                  {
                    id: 'delete',
                    label: homeCopy.deleteWorkspace,
                    danger: true,
                    onSelect: () =>
                      onAction({ type: 'delete-workspace', workspaceId: workspace.id }),
                  },
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() => onAction({ type: 'workspace', workspaceId: workspace.id })}
              className="mt-3 block w-full min-w-0 text-start focus-visible:outline-none focus-visible:shadow-focus"
            >
              <span className="block truncate text-xs font-semibold">{workspace.name}</span>
              <span className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-text-muted">
                <span className="inline-flex shrink-0 items-center gap-1">
                  <BoardsGridIcon className="size-3.5 shrink-0" />
                  {workspace.boardCount} {homeCopy.boards}
                </span>
                <span className="truncate font-mono">
                  {homeCopy.opened}&nbsp; {formatRelativeTime(workspace.lastVisitedAt, now)}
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
}: {
  boards: Board[];
  now: Date;
  onAction: HomeAction;
  onToggleStar: (boardId: string) => void;
}) {
  return (
    <section className="mt-6" aria-labelledby="recent-boards-heading">
      <SectionHeading
        id="recent-boards-heading"
        title={homeCopy.recentlyViewedBoards}
        subtitle={homeCopy.recentlyViewedBoardsSubtitle}
        action={homeCopy.viewAllBoards}
        onAction={() => onAction({ type: 'boards' })}
      />
      <div className="mt-3 overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
        {boards.map((board, index) => (
          <div
            key={board.id}
            className={`flex min-h-[47px] items-center gap-3 px-3 py-2 transition-colors hover:bg-surface-2 sm:px-4 ${index ? 'border-t border-border' : ''}`}
          >
            <EntityAccentIcon iconId={board.iconId} size="row" className="rounded-md bg-bg" />
            <button
              type="button"
              onClick={() =>
                onAction({ type: 'board', boardId: board.id, workspaceId: board.workspaceId })
              }
              className="min-w-0 flex-1 truncate text-start text-[11px] font-medium focus-visible:outline-none focus-visible:shadow-focus"
            >
              {board.name}
            </button>
            <Badge className="hidden h-5 max-w-44 truncate rounded px-2 text-[9px] sm:inline-flex">
              <span aria-hidden="true" className="me-1 size-1.5 shrink-0 rounded-full bg-primary" />
              {board.workspaceName}
            </Badge>
            <span className="w-16 shrink-0 text-end font-mono text-[9px] text-text-muted sm:w-20">
              {formatRelativeTime(board.lastVisitedAt, now)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`${board.starred ? homeCopy.unstar : homeCopy.star}: ${board.name}`}
              aria-pressed={board.starred}
              onClick={() => onToggleStar(board.id)}
              className={`size-7 rounded-md ${board.starred ? 'text-warning-foreground' : 'text-text-muted'}`}
            >
              <HomeGlyph code="star" className="size-4" filled={board.starred} />
            </Button>
            <DropdownMenu
              label={`${homeCopy.boardMenu}: ${board.name}`}
              trigger={
                <button
                  type="button"
                  className="rounded p-1 text-text-muted hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <MoreIcon className="size-4" />
                </button>
              }
              items={[
                {
                  id: 'delete',
                  label: homeCopy.deleteBoard,
                  danger: true,
                  onSelect: () => onAction({ type: 'delete-board', boardId: board.id }),
                },
              ]}
            />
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
      className="flex min-h-[118px] flex-col items-start justify-between rounded-lg border border-border bg-surface p-3 text-start shadow-sm transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <span className="flex w-full items-start justify-between">
        <HomeIcon code={icon} className="size-7 rounded-md border border-border bg-bg" />
        <Badge className="h-[18px] rounded-full px-2 text-[9px]">{count}</Badge>
      </span>
      <span>
        <span className="block text-xs font-semibold">{title}</span>
        <span className="mt-1 block text-[10px] text-text-muted">{description}</span>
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
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 id={id} className="text-base font-semibold leading-tight">
          {title}
        </h2>
        <p className="mt-0.5 text-[10px] text-text-muted">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="shrink-0 text-[10px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:shadow-focus"
      >
        {action} ›
      </button>
    </div>
  );
}
