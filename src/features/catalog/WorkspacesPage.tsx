import { tr, type Language } from '../../shared/config/locale';
import { cn } from '../../shared/lib/cn';
import { glassPanelClass } from '../../shared/ui/glass';
import { SearchInput } from '../../shared/ui/primitives/Input';
import { Button } from '../../shared/ui/primitives/Button';
import { PlusIcon, ChevronDownIcon } from '../../shared/ui/primitives/icons';
import { DropdownMenu } from '../../shared/ui/overlays/DropdownMenu';
import { EntityAccentIcon } from '../../shared/ui/entity-icons/EntityAccentIcon';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { useWorkspaces } from './hooks/useCatalog';
import { useDirectoryFilters } from './hooks/useDirectoryFilters';
import { CatalogState, EmptyState } from './components/CatalogState';
import { CatalogHeading } from './components/CatalogHeading';
import './catalog.css';
export function WorkspacesPage({
  language,
  onCreate,
}: {
  language: Language;
  onCreate: () => void;
}) {
  const filters = useDirectoryFilters();
  const query = useWorkspaces(filters.debounced, filters.sort);
  const copy = (en: string, fa: string) => tr(language, en, fa);
  return (
    <>
      <CatalogHeading
        title={copy('Workspaces', 'فضاهای کاری')}
        count={query.data?.length}
        action={
          <Button size="sm" leadingIcon={<PlusIcon className="size-4" />} onClick={onCreate}>
            {copy('Create Workspace', 'ایجاد فضای کاری')}
          </Button>
        }
      />
      <div className={cn('catalog-toolbar rounded-lg', glassPanelClass)}>
        <SearchInput
          surface="glass"
          aria-label={copy('Search workspaces', 'جست‌وجوی فضای کاری')}
          placeholder={copy('Search workspaces…', 'جست‌وجوی فضای کاری…')}
          value={filters.search}
          onChange={(event) => filters.setFilter('search', event.target.value)}
          containerClassName="max-w-none flex-1"
        />
        <DropdownMenu
          label={copy('Sort workspaces', 'مرتب‌سازی فضاهای کاری')}
          trigger={
            <Button size="sm" variant="outline" surface="glass" className="gap-2">
              {filters.sort === 'recent'
                ? copy('Recently created', 'جدیدترین')
                : copy('Most boards', 'بیشترین برد')}
              <ChevronDownIcon className="size-4" />
            </Button>
          }
          items={[
            {
              id: 'recent',
              label: copy('Recently created', 'جدیدترین'),
              checked: filters.sort === 'recent',
              onSelect: () => filters.setFilter('sort', 'recent'),
            },
            {
              id: 'most_board',
              label: copy('Most boards', 'بیشترین برد'),
              checked: filters.sort === 'most_board',
              onSelect: () => filters.setFilter('sort', 'most_board'),
            },
          ]}
        />
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label={copy('Workspace layout', 'چیدمان فضای کاری')}
        >
          {(['grid', 'list'] as const).map((view) => (
            <Button
              key={view}
              size="sm"
              variant="outline"
              surface="glass"
              className="catalog-filter"
              aria-pressed={filters.view === view}
              onClick={() => filters.setFilter('view', view)}
            >
              {view === 'grid' ? copy('Grid', 'شبکه') : copy('List', 'فهرست')}
            </Button>
          ))}
        </div>
      </div>
      <CatalogState
        language={language}
        surface="glass"
        pending={query.isPending || filters.searching}
        error={query.error}
        onRetry={() => {
          void query.refetch();
        }}
      />
      {!query.error &&
        !filters.searching &&
        query.data &&
        (query.data.length ? (
          <div
            className={
              filters.view === 'grid'
                ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'
                : cn('divide-y divide-glass-border rounded-lg', glassPanelClass)
            }
          >
            {query.data.map((workspace) => (
              <AppLink
                key={workspace.id}
                href={`/workspaces/${workspace.id}`}
                className={cn(
                  'min-w-0 p-3 wrap-anywhere transition-colors hover:bg-glass-strong focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:shadow-focus',
                  filters.view === 'list'
                    ? 'flex flex-wrap items-center gap-x-4 gap-y-2 first:rounded-t-lg last:rounded-b-lg'
                    : cn('flex flex-col items-start rounded-lg', glassPanelClass),
                )}
              >
                <EntityAccentIcon iconId={workspace.iconId} />
                <div className={filters.view === 'list' ? 'min-w-0 flex-1 basis-24' : 'mt-3 pb-3'}>
                  <h2 className="text-sm font-semibold">
                    <bdi>{workspace.name}</bdi>
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-muted">
                    <bdi>{workspace.description || copy('No description', 'بدون توضیحات')}</bdi>
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full border border-glass-border bg-glass-field px-2 py-0.5 text-xs text-text-muted',
                    filters.view === 'grid' && 'mt-auto',
                  )}
                >
                  {workspace.boardCount} {copy('boards', 'برد')}
                </span>
              </AppLink>
            ))}
          </div>
        ) : (
          <EmptyState
            title={
              filters.search
                ? copy('No matching workspaces', 'فضای کاری مطابقی یافت نشد')
                : copy('Your work starts here', 'کار شما از اینجا آغاز می‌شود')
            }
            action={
              !filters.search && (
                <Button onClick={onCreate}>{copy('Create Workspace', 'ایجاد فضای کاری')}</Button>
              )
            }
          >
            {filters.search
              ? copy('Try a different search.', 'عبارت دیگری جست‌وجو کنید.')
              : copy(
                  'Bring your boards together in your first workspace.',
                  'بردهای خود را در اولین فضای کاری گرد هم بیاورید.',
                )}
          </EmptyState>
        ))}
    </>
  );
}
