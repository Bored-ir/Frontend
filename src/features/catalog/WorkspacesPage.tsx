import { tr, type Language } from '../../shared/config/locale';
import { SearchInput } from '../../shared/ui/primitives/Input';
import { Button } from '../../shared/ui/primitives/Button';
import { EntityAccentIcon } from '../../shared/ui/entity-icons/EntityAccentIcon';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { useWorkspaces } from './hooks/useCatalog';
import { useDirectoryFilters } from './hooks/useDirectoryFilters';
import { CatalogState, EmptyState } from './components/CatalogState';
import { CatalogHeading } from './components/CatalogHeading';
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
        description={copy(
          'Organize your projects. Find a workspace and keep things moving.',
          'پروژه‌ها را سازمان‌دهی کنید و فضای کاری خود را بیابید.',
        )}
        count={query.data?.length}
        action={
          <Button size="sm" onClick={onCreate}>
            + {copy('Create Workspace', 'ایجاد فضای کاری')}
          </Button>
        }
      />
      <div className="catalog-toolbar">
        <SearchInput
          aria-label={copy('Search workspaces', 'جست‌وجوی فضای کاری')}
          placeholder={copy('Search workspaces…', 'جست‌وجوی فضای کاری…')}
          value={filters.search}
          onChange={(event) => filters.setFilter('search', event.target.value)}
          containerClassName="max-w-none flex-1"
        />
        <label className="catalog-filter-label">
          <span className="sr-only">{copy('Sort workspaces', 'مرتب‌سازی فضای کاری')}</span>
          <select
            className="catalog-select"
            value={filters.sort}
            onChange={(event) => filters.setFilter('sort', event.target.value)}
            aria-label={copy('Sort workspaces', 'مرتب‌سازی فضای کاری')}
          >
            <option value="recent">{copy('Recently created', 'جدیدترین')}</option>
            <option value="most_board">{copy('Most boards', 'بیشترین برد')}</option>
          </select>
        </label>
        <div
          className="flex gap-1"
          role="group"
          aria-label={copy('Workspace layout', 'چیدمان فضای کاری')}
        >
          {(['grid', 'list'] as const).map((view) => (
            <Button
              key={view}
              size="sm"
              variant={filters.view === view ? 'secondary' : 'outline'}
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
              filters.view === 'grid' ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-2'
            }
          >
            {query.data.map((workspace) => (
              <AppLink
                key={workspace.id}
                href={`/workspaces/${workspace.id}`}
                className={`catalog-workspace block min-w-0 rounded-lg border border-border bg-surface p-4 shadow-sm transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-focus ${filters.view === 'list' ? 'flex items-center gap-4' : ''}`}
              >
                <EntityAccentIcon iconId={workspace.iconId} />
                <div className={filters.view === 'list' ? 'min-w-0 flex-1' : 'mt-3'}>
                  <h2 className="break-words text-sm font-semibold">
                    <bdi>{workspace.name}</bdi>
                  </h2>
                  <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-relaxed text-text-muted">
                    {workspace.description || copy('No description', 'بدون توضیحات')}
                  </p>
                </div>
                <span className="mt-3 inline-block rounded border border-border px-2 py-1 text-xs text-text-muted">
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
