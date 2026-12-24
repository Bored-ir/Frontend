import { useId, type Ref } from 'react';
import { KarBoardMark } from '../../shared/ui/primitives/KarBoardMark';
import { Button } from '../../shared/ui/primitives/Button';
import { SearchInput } from '../../shared/ui/primitives/Input';
import { DropdownMenu } from '../../shared/ui/overlays/DropdownMenu';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import type { AccountIdentity } from '../../shared/ui/navigation/header-types';
import { HeaderActions } from '../../shared/ui/navigation/HeaderActions';
import type { ProfileTheme } from '../../shared/config/theme';
import '../../shared/ui/navigation/header.css';
import { BellIcon, PlusIcon, SearchIcon, SidebarIcon } from '../../shared/ui/primitives/icons';
import type { SprintBoardTopbarControls } from '../../features/boards/components/SprintBoardHeader';
import { boardCopy } from '../../features/boards/lib/board-copy';
import type { BoardLocale } from '../../features/boards/types/board-types';

export type DemoSprintSearchControls = {
  query: string;
  searchOpen: boolean;
  onQuery: (value: string) => void;
  onSearchToggle: () => void;
  onSearchSubmit?: () => void;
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

export function DemoSprintBoardTopbar({
  boardControls,
  searchControls,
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
  user,
  brandHref,
}: {
  user: AccountIdentity;
  boardControls?: SprintBoardTopbarControls | undefined;
  searchControls?: DemoSprintSearchControls | undefined;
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
  brandHref: string;
}) {
  const copy = boardCopy[locale];
  const fa = locale === 'fa';
  const direction = fa ? 'rtl' : 'ltr';
  const searchId = useId();
  const search = boardControls ?? searchControls;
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
      data-board-controls={Boolean(search) || undefined}
      dir={direction}
    >
      {!search && navigationToggle}
      <div
        className="app-header app-header--glass sprint-topbar-panel"
        data-search-open={search?.searchOpen}
        dir={direction}
      >
        {search && navigationToggle}
        <AppLink
          href={brandHref}
          aria-label="KarBoard"
          className="sprint-mobile-brand rounded-control focus-visible:outline-none focus-visible:shadow-focus"
        >
          <KarBoardMark className="size-6" />
          <strong>KarBoard</strong>
        </AppLink>
        {search && (
          <div className="header-search sprint-global-search" id={searchId}>
            <SearchInput
              ref={searchRef ?? null}
              aria-label={copy.searchLabel}
              placeholder={copy.search}
              value={search.query}
              onChange={(event) => search.onQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') searchControls?.onSearchSubmit?.();
              }}
              surface="glass"
              containerClassName="max-w-none"
              trailing={
                <kbd aria-hidden="true">
                  <bdi dir="ltr">{navigator.platform.startsWith('Mac') ? '⌘ K' : 'Ctrl K'}</bdi>
                </kbd>
              }
            />
          </div>
        )}
        {search && (
          <Button
            className="sprint-mobile-search-toggle"
            variant="ghost"
            size="icon"
            surface="glass"
            aria-label={fa ? 'نمایش جست‌وجو' : 'Toggle search'}
            aria-expanded={search.searchOpen}
            aria-controls={searchId}
            onClick={search.onSearchToggle}
          >
            <SearchIcon className="size-5" />
          </Button>
        )}
        <HeaderActions
          language={locale}
          theme={theme}
          surface="glass"
          user={user}
          onThemeToggle={onTheme}
          profileTheme={profileTheme}
          {...(onProfileThemeChange ? { onProfileThemeChange } : {})}
          {...(themeControlsDisabled !== undefined ? { themeControlsDisabled } : {})}
          onLanguageToggle={onLocale}
          onViewProfile={onProfile}
          showLogout={false}
          notifications={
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
                items={[{ id: 'single', label: copy.createOne, onSelect: boardControls.onCreate }]}
              />
            </>
          )}
        </HeaderActions>
      </div>
    </header>
  );
}
