import { tr, formatTimestamp, type Language } from '../../shared/config/locale';
import { cn } from '../../shared/lib/cn';
import { glassPanelClass } from '../../shared/ui/glass';
import { Button } from '../../shared/ui/primitives/Button';
import { Badge } from '../../shared/ui/primitives/Badge';
import { PlusIcon } from '../../shared/ui/primitives/icons';
import { EntityAccentIcon } from '../../shared/ui/entity-icons/EntityAccentIcon';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import type { Workspace, BoardSummary } from './api/catalog-api';
import { useWorkspace, useWorkspaceBoards } from './hooks/useCatalog';
import { useWorkspaceMetrics } from './hooks/useWorkspaceMetrics';
import { CatalogState, EmptyState } from './components/CatalogState';
import { BoardEntry } from './components/BoardEntry';
import { FavoritesNotice } from './components/FavoriteButton';
export function WorkspacePage({
  id,
  language,
  onCreate,
}: {
  id: number;
  language: Language;
  onCreate: () => void;
}) {
  const workspace = useWorkspace(id);
  const boards = useWorkspaceBoards(id);
  if (!workspace.data || !boards.data || workspace.error || boards.error)
    return (
      <CatalogState
        language={language}
        surface="glass"
        pending={workspace.isPending || boards.isPending}
        error={workspace.error || boards.error}
        onRetry={() => {
          void workspace.refetch();
          void boards.refetch();
        }}
      />
    );
  return (
    <WorkspaceContent
      workspace={workspace.data}
      boards={boards.data}
      language={language}
      onCreate={onCreate}
    />
  );
}
function WorkspaceContent({
  workspace,
  boards,
  language,
  onCreate,
}: {
  workspace: Workspace;
  boards: BoardSummary[];
  language: Language;
  onCreate: () => void;
}) {
  const metrics = useWorkspaceMetrics(workspace.id, boards);
  const copy = (en: string, fa: string) => tr(language, en, fa);
  const failedStatus = metrics.statuses.some((query) => query.isError);
  const pendingStatus = metrics.statuses.some((query) => query.isPending);
  const tiles = [
    { label: copy('Total cards', 'کل کارت‌ها'), value: metrics.summary?.total },
    { label: copy('Completed cards', 'کارت‌های تکمیل‌شده'), value: metrics.summary?.completed },
    {
      label: copy('Weighted completion', 'پیشرفت کل کارت‌ها'),
      value: metrics.summary
        ? metrics.summary.completion === null
          ? copy('No cards', 'بدون کارت')
          : `${Math.round(metrics.summary.completion)}%`
        : undefined,
    },
    { label: copy('Accessible boards', 'بردهای در دسترس'), value: boards.length },
  ];
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <EntityAccentIcon iconId={workspace.iconId} />
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold leading-tight tracking-tight wrap-anywhere sm:text-[32px]">
              <bdi>{workspace.name}</bdi>
            </h1>
            <p className="mt-1 text-sm wrap-anywhere text-text-muted">
              <bdi>{workspace.description || copy('No description', 'بدون توضیحات')}</bdi>
            </p>
            {workspace.isArchived && (
              <Badge>{copy('Archived workspace', 'فضای کاری بایگانی‌شده')}</Badge>
            )}
          </div>
        </div>
        <Button size="sm" leadingIcon={<PlusIcon className="size-4" />} onClick={onCreate}>
          {copy('Create Board', 'ایجاد برد')}
        </Button>
      </header>
      <div className="mb-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className={cn('min-w-0 rounded-lg p-4', glassPanelClass)}>
            <h2 className="text-xs text-text-muted">{tile.label}</h2>
            <p className="mt-3 text-xl font-semibold wrap-anywhere sm:text-2xl">
              {tile.value ?? (failedStatus ? copy('Unavailable', 'ناموجود') : '…')}
            </p>
          </div>
        ))}
      </div>
      <p className="mb-6 text-xs text-text-muted">
        {copy(
          'Metrics cover all accessible boards in this workspace, including archived boards. Completion is completed cards ÷ total cards; an empty workspace has no completion percentage.',
          'آمار شامل همهٔ بردهای در دسترس این فضا، از جمله بایگانی‌شده‌هاست. پیشرفت برابر کارت‌های تکمیل‌شده تقسیم بر کل کارت‌هاست؛ برای فضای بدون کارت درصدی محاسبه نمی‌شود.',
        )}
      </p>
      {failedStatus && (
        <div className="mb-5">
          <CatalogState
            language={language}
            surface="glass"
            error={
              new Error(
                copy(
                  'Some board statistics are unavailable. Totals are withheld until every board responds.',
                  'آمار برخی بردها در دسترس نیست؛ مجموع تا دریافت آمار همهٔ بردها نمایش داده نمی‌شود.',
                ),
              )
            }
            onRetry={() => {
              metrics.statuses
                .filter((query) => query.isError)
                .forEach((query) => {
                  void query.refetch();
                });
            }}
          />
        </div>
      )}
      {pendingStatus && (
        <p
          role="status"
          className={cn('mb-4 rounded-lg p-3 text-sm text-text-muted', glassPanelClass)}
        >
          {copy('Loading board statistics…', 'در حال دریافت آمار بردها…')}
        </p>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-base font-semibold">
              {copy('Boards in this workspace', 'بردهای این فضای کاری')}{' '}
              <span className="text-xs text-text-muted">({boards.length})</span>
            </h2>
            <FavoritesNotice language={language} />
          </div>
          {boards.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {boards.map((board, index) => (
                <div key={board.id} className="flex min-w-0 flex-col">
                  <BoardEntry
                    board={board}
                    language={language}
                    status={
                      metrics.statuses[index]?.isError ? undefined : metrics.statuses[index]?.data
                    }
                  />
                  {metrics.statuses[index]?.isError && (
                    <p className="mt-1 text-xs text-danger-foreground">
                      {copy('Progress unavailable', 'پیشرفت در دسترس نیست')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title={copy('No boards in this workspace', 'در این فضای کاری بردی وجود ندارد')}
              action={<Button onClick={onCreate}>{copy('Create Board', 'ایجاد برد')}</Button>}
            />
          )}
        </section>
        <aside className={cn('min-w-0 rounded-lg p-4', glassPanelClass)}>
          <h2 className="mb-1 text-base font-semibold">
            {copy('Recent activity', 'فعالیت‌های اخیر')}
          </h2>
          <p className="mb-3 text-xs text-text-muted">
            {copy(
              'Up to 5 recent events per accessible board.',
              'حداکثر ۵ رویداد اخیر از هر برد در دسترس.',
            )}
          </p>
          {metrics.activity.some((query) => query.isPending) && (
            <p role="status" className="mb-3 text-sm text-text-muted">
              {copy('Loading activity…', 'در حال دریافت فعالیت‌ها…')}
            </p>
          )}
          {metrics.activity.some((query) => query.isError) && (
            <div className="mb-3">
              <CatalogState
                language={language}
                surface="glass"
                error={
                  new Error(
                    copy(
                      'Activity is incomplete. Some boards could not be loaded.',
                      'فعالیت‌ها کامل نیست؛ دریافت برخی بردها انجام نشد.',
                    ),
                  )
                }
                onRetry={() => {
                  metrics.activity
                    .filter((query) => query.isError)
                    .forEach((query) => {
                      void query.refetch();
                    });
                }}
              />
            </div>
          )}
          {metrics.recentActivity.length > 0 && (
            <ul className="divide-y divide-glass-border border-t border-glass-border">
              {metrics.recentActivity.map((item) => (
                <li
                  key={`${item.board_id}:${item.id}`}
                  className="space-y-1 py-3 wrap-anywhere last:pb-0"
                >
                  <p className="text-xs font-medium">
                    <bdi>{item.actor_display_name ?? copy('Unknown member', 'عضو نامشخص')}</bdi>
                  </p>
                  <p className="text-xs text-text-muted">
                    <bdi>{item.description || item.action}</bdi>
                  </p>
                  <AppLink
                    href={`/boards/${item.board_id}`}
                    className="rounded text-xs text-primary-foreground hover:underline focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <bdi>{boards.find((board) => board.id === item.board_id)?.name}</bdi>
                  </AppLink>
                  <time dateTime={item.created_at} className="block text-[11px] text-text-muted">
                    {formatTimestamp(item.created_at, language)}
                  </time>
                </li>
              ))}
            </ul>
          )}
          {!metrics.recentActivity.length && metrics.activity.every((query) => query.isSuccess) && (
            <p className="border-t border-glass-border pt-3 text-sm text-text-muted">
              {copy('No recent activity.', 'فعالیت اخیری وجود ندارد.')}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
