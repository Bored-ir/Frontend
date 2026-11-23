import {
  taskPriorityValues,
  taskPriorityConfig,
  type TaskPriority,
} from '../../../shared/lib/task-priority';
import type { Ref } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { SearchInput } from '../../../shared/ui/primitives/Input';
import { Avatar, AvatarGroup } from '../../../shared/ui/primitives/Avatar';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import {
  BellIcon,
  BoardIcon,
  CalendarIcon,
  ChevronDownIcon,
  FilterIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SidebarIcon,
  SunIcon,
} from '../../../shared/ui/primitives/icons';
import type { TaskPerson } from '../../tasks/public-api';
import { navigate } from '../../../shared/hooks/usePathname';
import { boardCopy } from '../lib/board-copy';
import type { BoardLocale } from '../types/board-types';

type TopbarProps = {
  userName?: string | undefined;
  canCreate?: boolean;
  apiMode?: boolean;
  navigationToggleRef: Ref<HTMLButtonElement>;
  searchRef: Ref<HTMLInputElement>;
  locale: BoardLocale;
  theme: 'light' | 'dark';
  navigationOpen: boolean;
  searchOpen: boolean;
  query: string;
  myWork: boolean;
  onQuery: (value: string) => void;
  onMyWork: () => void;
  onNavigation: () => void;
  onSearchToggle: () => void;
  onTheme: () => void;
  onLocale: () => void;
  onCreate: () => void;
  onProfile: () => void;
};
export function SprintBoardTopbar(props: TopbarProps) {
  const {
    navigationToggleRef,
    searchRef,
    locale,
    theme,
    navigationOpen,
    searchOpen,
    query,
    myWork,
    onQuery,
    onMyWork,
    onNavigation,
    onSearchToggle,
    onTheme,
    onLocale,
    onCreate,
    onProfile,
  } = props;
  const copy = boardCopy[locale];
  return (
    <header
      className="sprint-topbar"
      data-search-open={searchOpen}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      <Button
        variant="ghost"
        size="icon"
        className="sprint-navigation-toggle"
        ref={navigationToggleRef}
        aria-label={navigationOpen ? copy.closeNavigation : copy.openNavigation}
        aria-expanded={navigationOpen}
        onClick={onNavigation}
      >
        <SidebarIcon />
      </Button>
      <a
        href={props.apiMode ? '/home' : '/sprint-board?mode=demo'}
        onClick={(event) => {
          if (props.apiMode) {
            event.preventDefault();
            navigate('/home');
          }
        }}
        className="sprint-mobile-brand"
      >
        <BoardIcon />
        <strong>KarBoard</strong>
        <Badge tone="primary">{locale === 'fa' ? 'اسپرینت' : 'SPRINT'}</Badge>
      </a>
      <div className="sprint-global-search">
        <SearchInput
          ref={searchRef}
          aria-label={copy.searchLabel}
          placeholder={
            props.apiMode
              ? locale === 'fa'
                ? 'جست‌وجوی عنوان و توضیحات وظیفه…'
                : 'Search task titles and descriptions…'
              : copy.search
          }
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
        <kbd>⌘ K</kbd>
      </div>
      <div className="sprint-cycle-switch">
        <span>{copy.activeCycle}</span>
        <button type="button" disabled={props.apiMode} aria-pressed={myWork} onClick={onMyWork}>
          {copy.myWork}
        </button>
      </div>
      <Button
        className="sprint-mobile-search-toggle"
        variant="ghost"
        size="icon"
        aria-label={locale === 'fa' ? 'نمایش جست‌وجو' : 'Toggle search'}
        aria-expanded={searchOpen}
        onClick={onSearchToggle}
      >
        <SearchIcon />
      </Button>
      <Tooltip
        content={theme === 'dark' ? 'Warm Stone · Light mode' : 'Graphite Sunset · Dark mode'}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          onClick={onTheme}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </Button>
      </Tooltip>
      <Button
        variant="ghost"
        size="sm"
        aria-label={locale === 'fa' ? 'Switch to English' : 'تغییر زبان به فارسی'}
        onClick={onLocale}
        className="sprint-language-switch"
      >
        {locale === 'fa' ? 'EN' : 'فا'}
      </Button>
      <DropdownMenu
        label={locale === 'fa' ? 'اعلان‌ها' : 'Notifications'}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            aria-label={locale === 'fa' ? 'اعلان‌ها' : 'Notifications'}
          >
            <BellIcon />
          </Button>
        }
        items={[
          {
            id: 'empty',
            label: props.apiMode
              ? locale === 'fa'
                ? 'اعلان‌ها در این نما متصل نیستند.'
                : 'Notifications are not connected in this view.'
              : locale === 'fa'
                ? 'اعلان جدیدی وجود ندارد.'
                : 'You’re all caught up.',
            disabled: true,
          },
        ]}
      />
      <Button
        className="sprint-topbar-create board-gradient-button"
        size="sm"
        leadingIcon={<PlusIcon />}
        onClick={onCreate}
        disabled={props.canCreate === false}
      >
        {copy.create}
      </Button>
      <Button variant="ghost" size="icon" aria-label={copy.profile} onClick={onProfile}>
        <Avatar name={props.userName ?? 'Aria Chen'} size="sm" />
      </Button>
    </header>
  );
}

type HeaderProps = {
  apiMode?: boolean;
  boardName?: string | undefined;
  boardCategory?: string | undefined;
  backgroundColor?: string | undefined;
  sprintDurationDays?: number | undefined;
  sprintNumber?: number | undefined;
  isArchived?: boolean | undefined;
  availablePriorities?: TaskPriority[] | undefined;
  locale: BoardLocale;
  people: Array<Pick<TaskPerson, 'name' | 'src'>>;
  priority: TaskPriority | '';
  onPriority: (value: TaskPriority | '') => void;
  sort: string;
  onSort: (value: 'manual' | 'priority' | 'title') => void;
  myWork: boolean;
  onMyWork: () => void;
};
export function SprintBoardHeader({
  locale,
  people,
  priority,
  onPriority,
  sort,
  onSort,
  myWork,
  onMyWork,
  apiMode = false,
  boardName,
  boardCategory,
  backgroundColor,
  sprintDurationDays,
  sprintNumber,
  isArchived,
  availablePriorities,
}: HeaderProps) {
  const copy = boardCopy[locale];
  return (
    <section className="sprint-board-heading" aria-label={apiMode ? boardName : copy.sprint}>
      <div className="sprint-heading-copy">
        <p>
          {locale === 'fa' ? 'اسپرینت‌ها' : 'SPRINTS'} <span>/</span>{' '}
          <span>{copy.activeCycle}</span>
        </p>
        <h1>
          {apiMode
            ? `${boardName} · ${locale === 'fa' ? 'اسپرینت' : 'Sprint'} ${sprintNumber ?? '—'}`
            : copy.sprint}{' '}
          <Badge>
            {apiMode && isArchived ? (locale === 'fa' ? 'بایگانی‌شده' : 'Archived') : copy.active}
          </Badge>
        </h1>
        {apiMode && (
          <p>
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
        {!apiMode && (
          <div>
            <span>
              <CalendarIcon />
              <bdi>Oct 14 – Oct 28, 2024</bdi>
            </span>
            <strong>{copy.remaining}</strong>
          </div>
        )}
      </div>
      <div className="sprint-board-tools">
        <AvatarGroup people={people} max={3} />
        <div className="sprint-tool-actions">
          <Tooltip content={copy.myWork}>
            <Button
              variant="ghost"
              size="sm"
              aria-label={copy.myWork}
              aria-pressed={myWork}
              onClick={onMyWork}
              disabled={apiMode}
            >
              <BoardIcon />
            </Button>
          </Tooltip>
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
                label: `${copy.allPriorities}${!priority ? ' ✓' : ''}`,
                onSelect: () => onPriority(''),
              },
              ...(availablePriorities ?? (apiMode ? [] : taskPriorityValues)).map((value) => ({
                id: value,
                label: `${taskPriorityConfig[value][locale]}${priority === value ? ' ✓' : ''}`,
                onSelect: () => onPriority(value),
              })),
            ]}
          />
          <DropdownMenu
            label={locale === 'fa' ? 'ترتیب وظایف' : 'Sort tasks'}
            trigger={
              <Button variant="outline" size="sm">
                <span className="sprint-status-dot tone-peach" />
                {locale === 'fa' ? 'ترتیب' : `Sort: ${sort[0]?.toUpperCase()}${sort.slice(1)}`}
                <ChevronDownIcon />
              </Button>
            }
            items={(['manual', 'priority', 'title'] as const).map((value) => ({
              id: value,
              label: `${value.charAt(0).toUpperCase()}${value.slice(1)}${sort === value ? ' ✓' : ''}`,
              onSelect: () => onSort(value),
            }))}
          />
        </div>
      </div>
    </section>
  );
}
