import { SprintOverviewFold } from './SprintOverviewFold';
import { taskPriorityValues, taskPriorityConfig } from '../../../shared/lib/task-priority';
import { useId, type ReactNode, type Ref } from 'react';
import { formatDateOnlyRange } from '../../../shared/config/locale';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import { Button } from '../../../shared/ui/primitives/Button';
import { SearchInput } from '../../../shared/ui/primitives/Input';
import { AvatarGroup } from '../../../shared/ui/primitives/Avatar';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { AppLink } from '../../../shared/ui/navigation/AppLink';
import type { AccountIdentity } from '../../../shared/ui/navigation/header-types';
import { HeaderActions } from '../../../shared/ui/navigation/HeaderActions';
import type { ProfileTheme } from '../../../shared/config/theme';
import '../../../shared/ui/navigation/header.css';
import {
  BellIcon,
  CalendarIcon,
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
import {
  formatSprintElapsed,
  formatSprintRemaining,
  formatSprintStart,
  sprintCalendar,
  type SprintTiming,
} from '../lib/sprint-timing';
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
  onCreateFromCsv?: () => void;
};
type TopbarProps = {
  user: AccountIdentity;
  apiMode?: boolean;
  boardControls?: SprintBoardTopbarControls | undefined;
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
    <header
      className="app-header-slot sprint-topbar"
      data-board-controls={Boolean(boardControls) || undefined}
      dir={direction}
    >
      {!boardControls && navigationToggle}
      <div
        className="app-header app-header--glass sprint-topbar-panel"
        data-search-open={boardControls?.searchOpen}
        dir={direction}
      >
        {boardControls && navigationToggle}
        <AppLink
          href="/home"
          aria-label="KarBoard"
          className="sprint-mobile-brand rounded-control focus-visible:outline-none focus-visible:shadow-focus"
        >
          <KarBoardMark className="size-6" />
          <strong>KarBoard</strong>
        </AppLink>
        {boardControls && (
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
                    <bdi dir="ltr">{navigator.platform.startsWith('Mac') ? '⌘ K' : 'Ctrl K'}</bdi>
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
        )}
        {boardControls && (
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
        )}
        <HeaderActions
          language={locale}
          theme={theme}
          surface="glass"
          user={props.user}
          onThemeToggle={onTheme}
          profileTheme={profileTheme}
          {...(onProfileThemeChange ? { onProfileThemeChange } : {})}
          {...(themeControlsDisabled !== undefined ? { themeControlsDisabled } : {})}
          onLanguageToggle={onLocale}
          onViewProfile={onProfile}
          showLogout={Boolean(onLogout)}
          {...(onLogout ? { onLogout } : {})}
          notifications={
            apiMode ? undefined : (
              <DropdownMenu
                label={fa ? 'اعلان‌ها' : 'Notifications'}
                trigger={
                  <Button variant="ghost" size="icon" surface="glass">
                    <BellIcon className="size-5" />
                  </Button>
                }
                items={[
                  {
                    id: 'empty',
                    label: fa ? 'اعلان جدیدی وجود ندارد.' : 'You’re all caught up.',
                    disabled: true,
                  },
                ]}
              />
            )
          }
        >
          {boardControls && (
            <>
              <SprintCycleSwitch
                locale={locale}
                myWork={boardControls.myWork}
                onChange={boardControls.onMyWorkChange}
              />
              <DropdownMenu
                label={copy.create}
                align="end"
                trigger={
                  <Button
                    className="sprint-topbar-create board-gradient-button"
                    leadingIcon={<PlusIcon className="size-4" />}
                    aria-label={copy.create}
                    disabled={!boardControls.canCreate}
                  >
                    <span>{copy.create}</span>
                  </Button>
                }
                items={[
                  { id: 'single', label: copy.createOne, onSelect: boardControls.onCreate },
                  ...(boardControls.onCreateFromCsv
                    ? [
                        {
                          id: 'csv',
                          label: copy.createCsv,
                          onSelect: boardControls.onCreateFromCsv,
                        },
                      ]
                    : []),
                ]}
              />
            </>
          )}
        </HeaderActions>
      </div>
    </header>
  );
}

type HeaderProps = {
  overviewCollapsed: boolean;
  apiMode?: boolean;
  boardName?: string | undefined;
  description?: string | undefined;
  workspaceId?: number | undefined;
  boardCategory?: string | undefined;
  backgroundColor?: string | undefined;
  sprintDurationDays?: number | undefined;
  sprintNumber?: number | undefined;
  currentSprintNumber?: number | undefined;
  isArchived?: boolean | undefined;
  timing?: SprintTiming | undefined;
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
  description,
  workspaceId,
  boardCategory,
  backgroundColor,
  sprintDurationDays,
  sprintNumber,
  currentSprintNumber,
  isArchived,
  timing,
  options,
}: HeaderProps) {
  const copy = boardCopy[locale];
  const fa = locale === 'fa';
  const current = !apiMode || (sprintNumber !== undefined && sprintNumber === currentSprintNumber);
  const { priority, setPriority, sort, setSort, myWork, setMyWork } = filters;
  const priorities = apiMode
    ? (options?.priorities.map((entry) => entry.value) ?? [])
    : taskPriorityValues;
  const dateRange = apiMode
    ? sprintCalendar(timing, locale)?.dateRange
    : fa
      ? formatDateOnlyRange('2024-10-14', '2024-10-28', locale)
      : 'Oct 14 – Oct 28, 2024';
  const remaining = apiMode ? timing && formatSprintRemaining(timing, locale) : copy.remaining;
  const sortLabels = fa
    ? { manual: 'دستی', priority: 'اولویت', title: 'عنوان' }
    : { manual: 'Manual', priority: 'Priority', title: 'Title' };
  return (
    <section className="sprint-board-heading" aria-label={apiMode ? boardName : copy.sprint}>
      <SprintOverviewFold collapsed={overviewCollapsed} className="sprint-heading-copy-fold">
        <div className="sprint-heading-copy">
          <p className="sprint-heading-trail">
            {fa ? 'اسپرینت‌ها' : 'SPRINTS'} <span aria-hidden="true">/</span>{' '}
            {current && <span className="sprint-heading-cycle">{copy.activeCycle}</span>}
            {workspaceId !== undefined && (
              <AppLink
                className="text-primary-foreground underline underline-offset-2"
                href={`/workspaces/${workspaceId}`}
              >
                {fa ? 'بازگشت به فضای کاری' : 'Back to workspace'}
              </AppLink>
            )}
          </p>
          <h1>
            {apiMode ? (
              <bdi>
                <bdi>{boardName}</bdi> · {fa ? 'اسپرینت' : 'Sprint'}{' '}
                <bdi>{sprintNumber ?? '—'}</bdi>
              </bdi>
            ) : (
              copy.sprint
            )}{' '}
            {(isArchived || current) && (
              <Badge>{isArchived ? (fa ? 'بایگانی‌شده' : 'Archived') : copy.active}</Badge>
            )}
          </h1>
          {apiMode && (
            <p className="sprint-heading-meta">
              {boardCategory && <Badge>{boardCategory}</Badge>}{' '}
              {backgroundColor && (
                <>
                  <span
                    style={{ backgroundColor }}
                    className="inline-block size-4 rounded-full border border-line"
                    aria-label={locale === 'fa' ? 'رنگ پس‌زمینهٔ برد' : 'Board background color'}
                  />{' '}
                  <bdi>{backgroundColor}</bdi> ·{' '}
                </>
              )}
              {sprintDurationDays} {locale === 'fa' ? 'روز' : 'days'}
            </p>
          )}
          {(dateRange || remaining) && (
            <div className="sprint-heading-timing">
              {dateRange && (
                <span className="sprint-heading-dates">
                  <CalendarIcon />
                  <bdi className="sprint-calendar-range">{dateRange}</bdi>
                </span>
              )}
              {remaining && <strong className="sprint-heading-remaining">{remaining}</strong>}
            </div>
          )}
          {apiMode && timing?.sprint_start_at && (
            <p className="sprint-heading-start">
              <span className="sprint-heading-start-time">
                {fa ? 'شروع اسپرینت' : 'Sprint started'}{' '}
                <time dateTime={timing.sprint_start_at}>
                  {formatSprintStart(timing.sprint_start_at, locale)}
                </time>
              </span>
              <span className="sprint-heading-elapsed">
                {formatSprintElapsed(timing.elapsed_days, locale)}
              </span>
            </p>
          )}
        </div>
      </SprintOverviewFold>
      {description?.trim() && (
        <SprintOverviewFold
          collapsed={overviewCollapsed}
          className="sprint-heading-description-fold"
        >
          <p className="sprint-heading-description" dir="auto">
            {description}
          </p>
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
