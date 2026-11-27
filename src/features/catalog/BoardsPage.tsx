import { tr, type Language } from '../../shared/config/locale';
import { cn } from '../../shared/lib/cn';
import { glassPanelClass } from '../../shared/ui/glass';
import { Button } from '../../shared/ui/primitives/Button';
import { SearchInput } from '../../shared/ui/primitives/Input';
import { PlusIcon } from '../../shared/ui/primitives/icons';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { useFavorites } from '../favorites/favorites';
import { useDashboard } from './hooks/useCatalog';
import { useDirectoryFilters } from './hooks/useDirectoryFilters';
import { CatalogHeading } from './components/CatalogHeading';
import { CatalogState, EmptyState } from './components/CatalogState';
import { BoardEntry } from './components/BoardEntry';
import { FavoritesNotice, StarGlyph } from './components/FavoriteButton';
import './catalog.css';
export function BoardsPage({
  language,
  starred = false,
  onCreate,
}: {
  language: Language;
  starred?: boolean;
  onCreate: () => void;
}) {
  const filters = useDirectoryFilters();
  const favorites = useFavorites();
  const query = useDashboard(filters.debounced, starred ? 'all' : filters.access);
  const accessible = useDashboard();
  const savedCount = accessible.data?.groups
    .flatMap((group) => group.boards)
    .filter((board) => favorites.ids.includes(board.id)).length;
  const groups = query.data?.groups
    .map((group) => ({
      ...group,
      boards: group.boards.filter((board) => !starred || favorites.ids.includes(board.id)),
    }))
    .filter((group) => group.boards.length);
  const count = starred
    ? groups?.reduce((total, group) => total + group.boards.length, 0)
    : query.data?.totalBoardCount;
  const copy = (en: string, fa: string) => tr(language, en, fa);
  return (
    <>
      <CatalogHeading
        title={
          starred ? copy('Starred Boards', 'بردهای ستاره‌دار') : copy('My Boards', 'بردهای من')
        }
        count={count}
        description={
          <div className="space-y-1">
            <p>
              {starred
                ? copy('Your favorite boards, one click away.', 'بردهای محبوب شما در دسترس‌اند.')
                : copy(
                    'Every board you can access, organized by workspace.',
                    'همهٔ بردهای در دسترس، به تفکیک فضای کاری.',
                  )}
            </p>
            <FavoritesNotice language={language} />
          </div>
        }
        action={
          <Button size="sm" leadingIcon={<PlusIcon className="size-4" />} onClick={onCreate}>
            {copy('Create Board', 'ایجاد برد')}
          </Button>
        }
      />
      <div className={cn('catalog-toolbar rounded-lg', glassPanelClass)}>
        <SearchInput
          surface="glass"
          aria-label={copy('Search boards', 'جست‌وجوی برد')}
          placeholder={copy('Search boards…', 'جست‌وجوی برد…')}
          value={filters.search}
          onChange={(event) => filters.setFilter('search', event.target.value)}
          containerClassName="max-w-none flex-1"
        />
        {!starred && (
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label={copy('Board access', 'دسترسی برد')}
          >
            {(['all', 'manageable'] as const).map((access) => (
              <Button
                key={access}
                size="sm"
                variant="outline"
                surface="glass"
                className="catalog-filter"
                aria-pressed={filters.access === access}
                onClick={() => filters.setFilter('access', access)}
              >
                {access === 'all' ? copy('All', 'همه') : copy('Manageable', 'قابل مدیریت')}
              </Button>
            ))}
          </div>
        )}
      </div>
      <CatalogState
        language={language}
        surface="glass"
        pending={query.isPending || filters.searching || (starred && accessible.isPending)}
        error={query.error || (starred ? accessible.error : null)}
        onRetry={() => {
          void query.refetch();
          if (starred) void accessible.refetch();
        }}
      />
      {!query.error &&
        !(starred && accessible.error) &&
        !filters.searching &&
        groups &&
        (groups.length ? (
          <div className="space-y-6">
            {groups.map((group, index) => (
              <section key={group.boards[0]?.id ?? index}>
                <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <bdi className="min-w-0 wrap-anywhere">{group.name}</bdi>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-xs text-text-muted',
                      glassPanelClass,
                    )}
                  >
                    {starred ? group.boards.length : group.boardCount}
                  </span>
                </h2>
                <div
                  className={
                    starred
                      ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'
                      : cn('divide-y divide-glass-border rounded-lg', glassPanelClass)
                  }
                >
                  {group.boards.map((board) => (
                    <BoardEntry
                      key={board.id}
                      board={board}
                      language={language}
                      view={starred ? 'grid' : 'list'}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={
              starred && (
                <span className="relative rounded-xl border border-glass-border bg-glass-field p-5 text-warning-foreground">
                  <StarGlyph filled className="size-12" />
                  <span className="absolute -end-1 -top-1 rounded-full bg-primary px-1.5 text-sm text-on-primary">
                    +
                  </span>
                </span>
              )
            }
            title={
              starred && savedCount === 0
                ? copy('No starred boards yet', 'هنوز برد ستاره‌داری ندارید')
                : filters.search
                  ? copy('No matching boards', 'برد مطابقی یافت نشد')
                  : copy('No boards yet', 'هنوز بردی وجود ندارد')
            }
            action={
              starred ? (
                <AppLink
                  href="/boards"
                  className="inline-flex h-button-md items-center rounded-control bg-primary px-control-px text-control font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:shadow-focus active:bg-primary-active"
                >
                  {copy('Browse Boards', 'مشاهدهٔ بردها')}
                </AppLink>
              ) : (
                !filters.search && (
                  <Button onClick={onCreate}>{copy('Create Board', 'ایجاد برد')}</Button>
                )
              )
            }
          >
            {starred && savedCount === 0
              ? copy(
                  'Star the boards you use most to keep them close at hand.',
                  'بردهای پرکاربرد را ستاره‌دار کنید تا به آسانی به آن‌ها بازگردید.',
                )
              : copy(
                  'Try a different search or access filter.',
                  'جست‌وجو یا فیلتر دسترسی را تغییر دهید.',
                )}
          </EmptyState>
        ))}
    </>
  );
}
