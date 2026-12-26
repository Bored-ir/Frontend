import { Header } from '../../../shared/ui/navigation/Header';
import { SprintOverviewFold } from './SprintOverviewFold';
import { taskPriorityValues, taskPriorityConfig } from '../../../shared/lib/task-priority';
import { useId, type ReactNode, type Ref } from 'react';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import { Button } from '../../../shared/ui/primitives/Button';
import { SearchInput } from '../../../shared/ui/primitives/Input';
import { AvatarGroup } from '../../../shared/ui/primitives/Avatar';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { AppLink } from '../../../shared/ui/navigation/AppLink';
import type { AccountIdentity } from '../../../shared/ui/navigation/header-types';
import type { ProfileTheme } from '../../../shared/config/theme';
import {
  ChevronDownIcon,
  FilterIcon,
  PlusIcon,
  SearchIcon,
  SidebarIcon,
} from '../../../shared/ui/primitives/icons';
import type { TaskPerson } from '../../tasks/public-api';
import type { BoardFilterOptions } from '../api/board-schemas';
import type { BoardFilterState } from '../hooks/useBoardFilters';
import { boardCopy } from '../lib/board-copy';
import type { BoardLocale } from '../types/board-types';

export type SprintBoardTopbarControls = {
  canCreate: boolean;
  searchOpen: boolean;
  query: string;
  useEmbedding: boolean;
  myWork: boolean;
  onQuery: (value: string) => void;
  onEmbeddingToggle: () => void;
  onMyWorkChange: (enabled: boolean) => void;
  onSearchToggle: () => void;
  onCreate: () => void;
};
type TopbarProps = {
  user: AccountIdentity;
  apiMode?: boolean;
  boardControls?: SprintBoardTopbarControls | undefined;
  pageActions?: ReactNode;
  navigationToggleRef: Ref<HTMLButtonElement>;
  searchRef?: Ref<HTMLInputElement> | undefined;
  locale: BoardLocale;
  theme: 'light' | 'dark';
  navigationOpen: boolean;
  onNavigation: () => void;
  onTheme: () => void;
  profileTheme?: ProfileTheme;
  onProfileThemeChange?: (theme: ProfileTheme) => void;
  themeControlsDisabled?: boolean;
  onLocale: () => void;
  onProfile: () => void;
  onLogout?: (() => void) | undefined;
};

function SprintCycleSwitch({
  locale,
  myWork,
  onChange,
}: {
  locale: BoardLocale;
  myWork: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const name = useId();
  const copy = boardCopy[locale];
  return (
    <div className="sprint-cycle-switch" role="radiogroup" aria-label={copy.taskScope}>
      {[false, true].map((showMyWork) => (
        <label key={String(showMyWork)}>
          <input
            type="radio"
            name={name}
            value={showMyWork ? 'my-work' : 'active-cycle'}
            checked={myWork === showMyWork}
            onChange={() => onChange(showMyWork)}
          />
          {showMyWork ? copy.myWork : copy.activeCycle}
        </label>
      ))}
    </div>
  );
}

export function SprintBoardTopbar(props: TopbarProps) {
  const {
    apiMode,
    boardControls,
    pageActions,
    navigationToggleRef,
    searchRef,
    locale,
    theme,
    navigationOpen,
    onNavigation,
    onTheme,
    profileTheme = 'theme_1',
    onProfileThemeChange,
    themeControlsDisabled,
    onLocale,
    onProfile,
    onLogout,
  } = props;
  const copy = boardCopy[locale];
  const fa = locale === 'fa';
  const direction = fa ? 'rtl' : 'ltr';
  const searchId = useId();
  const semanticSearchLabel = fa ? 'جست‌وجوی معنایی' : 'Semantic search';
  const searchPlaceholder = boardControls?.useEmbedding
    ? fa
      ? 'توصیف وظیفه…'
      : 'Describe…'
    : fa
      ? 'جست‌وجو…'
      : 'Search…';
  const navigationToggle = (
    <Button
      variant="ghost"
      size="icon"
      surface="glass"
      className="sprint-navigation-toggle"
      ref={navigationToggleRef}
      aria-label={navigationOpen ? copy.closeNavigation : copy.openNavigation}
      aria-expanded={navigationOpen}
      onClick={onNavigation}
    >
      <SidebarIcon className="size-5" />
    </Button>
  );
  return (
    <div className="app-header-slot sprint-topbar" dir={direction}>
      <Header
        variant="glass"
        className="sprint-topbar-panel"
        user={props.user}
        language={locale}
        theme={theme}
        onThemeToggle={onTheme}
        profileTheme={profileTheme}
        {...(onProfileThemeChange ? { onProfileThemeChange } : {})}
        {...(themeControlsDisabled !== undefined ? { themeControlsDisabled } : {})}
        onLanguageToggle={onLocale}
        onViewProfile={onProfile}
        {...(onLogout ? { onLogout } : {})}
        leading={
          <>
            {navigationToggle}
            <AppLink
              href="/home"
              aria-label="KarBoard"
              className="sprint-mobile-brand rounded-control focus-visible:outline-none focus-visible:shadow-focus"
            >
              <KarBoardMark className="size-6" />
              <strong>KarBoard</strong>
            </AppLink>
          </>
        }
        searchSlot={
          boardControls ? (
            <div className="sprint-search-slot" data-search-open={boardControls.searchOpen}>
              <div className="header-search sprint-global-search" id={searchId}>
                <SearchInput
                  ref={searchRef ?? null}
                  aria-label={copy.searchLabel}
                  placeholder={apiMode ? searchPlaceholder : copy.search}
                  value={boardControls.query}
                  onChange={(event) => boardControls.onQuery(event.target.value)}
                  surface="glass"
                  containerClassName="max-w-none"
                  trailing={
                    <>
                      <kbd aria-hidden="true">
                        <bdi dir="ltr">
                          {navigator.platform.startsWith('Mac') ? '⌘ K' : 'Ctrl K'}
                        </bdi>
                      </kbd>
                      {apiMode && (
                        <button
                          type="button"
                          className="sprint-semantic-toggle"
                          aria-description={semanticSearchLabel}
                          aria-pressed={boardControls.useEmbedding}
                          title={semanticSearchLabel}
                          onClick={boardControls.onEmbeddingToggle}
                        >
                          AI
                        </button>
                      )}
                    </>
                  }
                />
              </div>

              <Button
                className="sprint-mobile-search-toggle"
                variant="ghost"
                size="icon"
                surface="glass"
                aria-label={fa ? 'نمایش جست‌وجو' : 'Toggle search'}
                aria-expanded={boardControls.searchOpen}
                aria-controls={searchId}
                onClick={boardControls.onSearchToggle}
              >
                <SearchIcon className="size-5" />
              </Button>
            </div>
          ) : null
        }
      >
        {pageActions}
        {boardControls && (
          <>
            <SprintCycleSwitch
              locale={locale}
              myWork={boardControls.myWork}
              onChange={boardControls.onMyWorkChange}
            />
            <Button
              className="sprint-topbar-create board-gradient-button"
              leadingIcon={<PlusIcon className="size-4" />}
              aria-label={copy.create}
              onClick={boardControls.onCreate}
              disabled={!boardControls.canCreate}
            >
              <span>{copy.create}</span>
            </Button>
          </>
        )}
      </Header>
    </div>
  );
}

type HeaderProps = {
  overviewCollapsed?: boolean;
  apiMode?: boolean;
  boardName?: string | undefined;
  workspaceId?: number | undefined;
  isArchived?: boolean | undefined;

  options?: BoardFilterOptions | undefined;
  filters: BoardFilterState;
  locale: BoardLocale;
  people: Array<Pick<TaskPerson, 'name' | 'src'>>;
  membership?: ReactNode;
  settings?: ReactNode;
};

function SprintFacetMenu({
  label,
  allLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  allLabel: string;
  value: string;
  options: string[] | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <DropdownMenu
      label={label}
      trigger={
        <Button
          variant="outline"
          size="sm"
          data-active={Boolean(value)}
          aria-description={value || undefined}
          disabled={!options}
        >
          {label}
          {value && <bdi className="sprint-facet-value">{value}</bdi>}
          <ChevronDownIcon />
        </Button>
      }
      items={['', ...(options ?? [])].map((option) => ({
        id: option,
        label: option || allLabel,
        checked: value === option,
        onSelect: () => onChange(option),
      }))}
    />
  );
}

export function SprintBoardHeader({
  overviewCollapsed,
  locale,
  people,
  membership,
  settings,
  filters,
  apiMode = false,
  boardName,
  workspaceId,
  isArchived,
  options,
}: HeaderProps) {
  const copy = boardCopy[locale];
  const fa = locale === 'fa';
  const { priority, setPriority, sort, setSort, myWork, setMyWork } = filters;
  const priorities = apiMode
    ? (options?.priorities.map((entry) => entry.value) ?? [])
    : taskPriorityValues;

  const heading = (
    <div className="sprint-heading-copy">
      <h1>
        <bdi>{apiMode ? boardName : copy.sprint}</bdi>{' '}
        <Badge tone={isArchived ? 'neutral' : 'primary'}>
          {isArchived ? (fa ? 'بایگانی‌شده' : 'Archived') : copy.active}
        </Badge>
      </h1>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {!apiMode && <strong className="text-primary-foreground">{copy.remaining}</strong>}
        {workspaceId !== undefined && (
          <AppLink className="text-text-muted underline" href={`/workspaces/${workspaceId}`}>
            {fa ? 'بازگشت به فضای کاری' : 'Back to workspace'}
          </AppLink>
        )}
      </div>
    </div>
  );
  const sortLabels = fa
    ? { manual: 'دستی', priority: 'اولویت', title: 'عنوان' }
    : { manual: 'Manual', priority: 'Priority', title: 'Title' };
  return (
    <section className="sprint-board-heading" aria-label={apiMode ? boardName : copy.sprint}>
      {apiMode ? (
        heading
      ) : (
        <SprintOverviewFold
          collapsed={Boolean(overviewCollapsed)}
          className="sprint-heading-copy-fold"
        >
          {heading}
        </SprintOverviewFold>
      )}
      <div className="sprint-board-tools">
        <SprintCycleSwitch locale={locale} myWork={myWork} onChange={setMyWork} />
        {(settings || membership || people.length > 0) && (
          <div className="sprint-heading-roster">
            {membership ??
              (people.length > 0 && (
                <AvatarGroup className="sprint-heading-people" people={people} max={3} />
              ))}
            {settings}
          </div>
        )}
        <div className="sprint-tool-actions">
          <DropdownMenu
            label={copy.filter}
            trigger={
              <Button
                variant="outline"
                size="sm"
                aria-label={copy.filter}
                data-active={Boolean(priority)}
              >
                <FilterIcon />
                {copy.filter}
                {priority && <i className="sprint-status-dot tone-purple" />}
              </Button>
            }
            items={[
              {
                id: 'all',
                label: copy.allPriorities,
                checked: !priority,
                onSelect: () => setPriority(''),
              },
              ...priorities.map((value) => ({
                id: value,
                label: taskPriorityConfig[value][locale],
                checked: priority === value,
                onSelect: () => setPriority(value),
              })),
            ]}
          />
          <DropdownMenu
            label={locale === 'fa' ? 'ترتیب وظایف' : 'Sort tasks'}
            trigger={
              <Button variant="outline" size="sm">
                <span className="sprint-status-dot tone-peach" />
                {fa ? 'ترتیب' : `Sort: ${sortLabels[sort]}`}
                <ChevronDownIcon />
              </Button>
            }
            items={(['manual', 'priority', 'title'] as const).map((value) => ({
              id: value,
              label: sortLabels[value],
              checked: sort === value,
              onSelect: () => setSort(value),
            }))}
          />
          {apiMode && (
            <>
              <SprintFacetMenu
                label={fa ? 'برچسب' : 'Label'}
                allLabel={fa ? 'همه' : 'All'}
                value={filters.label}
                options={options?.labels}
                onChange={filters.setLabel}
              />
              <SprintFacetMenu
                label={fa ? 'امتیاز' : 'Story points'}
                allLabel={fa ? 'همه' : 'All'}
                value={filters.storyPoint === null ? '' : String(filters.storyPoint)}
                options={options?.story_points.map(String)}
                onChange={(value) => filters.setStoryPoint(value === '' ? null : Number(value))}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
