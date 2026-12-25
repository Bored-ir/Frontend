import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  SprintBoardTopbar,
  type SprintBoardTopbarControls,
} from '../../features/boards/components/SprintBoardHeader';
import {
  SprintBoardNavigation,
  type SprintNavigation,
  type SprintSidebarSelection,
} from '../../features/boards/components/SprintBoardNavigation';
import {
  SprintBoardMobileNavigation,
  type SprintBoardMobileActions,
} from '../../features/boards/components/SprintBoardMobileNavigation';
import { useBoardMedia } from '../../features/boards/hooks/useBoardMedia';
import type { SidebarAccount } from '../../shared/ui/navigation/sidebar-types';
import type { BoardLocale } from '../../features/boards/types/board-types';
import type { ProfileTheme, Theme } from '../../shared/config/theme';
import '../styles/sprint-board.css';
import '../styles/sprint-board-navigation.css';

export type SprintWorkspaceChrome = {
  account: SidebarAccount;
  apiMode: boolean;
  locale: BoardLocale;
  navigation: SprintNavigation;
  theme: Theme;
  profileTheme?: ProfileTheme;
  themeControlsDisabled?: boolean;
  title: string;
  sprint: SprintSidebarSelection;
  onLocale: () => void;
  onProfile: () => void;
  onProfileThemeChange?: (theme: ProfileTheme) => void;
  onTheme: () => void;
};

export function SprintWorkspaceLayout({
  account,
  apiMode,
  locale,
  navigation,
  theme,
  profileTheme,
  themeControlsDisabled,
  title,
  sprint,
  onLocale,
  onProfile,
  onProfileThemeChange,
  onTheme,
  children,
  overlays,
  boardControls,
  pageActions,
  searchRef,
  boardActions,
  onEscape,
}: SprintWorkspaceChrome & {
  children: ReactNode;
  overlays?: ReactNode;
  boardControls?: SprintBoardTopbarControls;
  pageActions?: ReactNode;
  searchRef?: Ref<HTMLInputElement>;
  boardActions?: SprintBoardMobileActions;
  onEscape?: () => boolean;
}) {
  const drawer = useBoardMedia('(max-width: 767px)');
  const [open, setOpen] = useState(() => !window.matchMedia('(max-width: 767px)').matches);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const dir = locale === 'fa' ? 'rtl' : 'ltr';

  useEffect(() => {
    const root = document.documentElement;
    const previous = { lang: root.lang, dir: root.dir, title: document.title };
    root.lang = locale;
    root.dir = dir;
    document.title = `${title} — KarBoard`;
    return () => {
      root.lang = previous.lang;
      root.dir = previous.dir;
      document.title = previous.title;
    };
  }, [locale, dir, title]);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setOpen(!media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const closeNavigation = useCallback(() => {
    setOpen(false);
    if (!drawer) toggleRef.current?.focus({ preventScroll: true });
  }, [drawer]);
  const toggleNavigation = () => setOpen((current) => !current);

  return (
    <div
      className="sprint-board"
      data-theme={theme}
      data-navigation-open={open && !drawer}
      lang={locale}
      dir={dir}
      onKeyDown={(event) => {
        if (
          event.key !== 'Escape' ||
          event.defaultPrevented ||
          document.querySelector('dialog[open]')
        )
          return;
        if (!onEscape?.() && open) closeNavigation();
      }}
    >
      <div className="sprint-board-backdrop glass-showcase-backdrop" aria-hidden="true" />
      <a href="#sprint-workspace" className="sprint-skip-link">
        {locale === 'fa' ? 'رفتن به محتوای اسپرینت' : 'Skip to sprint workspace'}
      </a>
      <SprintBoardNavigation
        open={open}
        locale={locale}
        sprint={sprint}
        apiMode={apiMode}
        account={account}
        navigation={navigation}
        presentation={drawer ? 'drawer' : 'inline'}
        onOpen={() => {
          setOpen(true);
          toggleRef.current?.focus({ preventScroll: true });
        }}
        onClose={closeNavigation}
        onProfile={onProfile}
      />
      <div className="sprint-app-main">
        <SprintBoardTopbar
          navigationToggleRef={toggleRef}
          searchRef={searchRef}
          apiMode={apiMode}
          user={account}
          boardControls={boardControls}
          pageActions={pageActions}
          locale={locale}
          theme={theme}
          {...(profileTheme ? { profileTheme } : {})}
          {...(themeControlsDisabled !== undefined ? { themeControlsDisabled } : {})}
          {...(onProfileThemeChange ? { onProfileThemeChange } : {})}
          navigationOpen={open}
          onNavigation={toggleNavigation}
          onTheme={onTheme}
          onLocale={onLocale}
          onProfile={onProfile}
          onLogout={account.onLogout}
        />
        <main
          id="sprint-workspace"
          className={boardControls ? 'sprint-board-workspace' : 'sprint-workspace-page'}
          dir={dir}
          tabIndex={-1}
        >
          {children}
        </main>
        <SprintBoardMobileNavigation
          locale={locale}
          boardActions={boardActions}
          navigation={apiMode ? navigation : undefined}
          navigationOpen={open}
          onNavigation={toggleNavigation}
        />
      </div>
      {overlays}
    </div>
  );
}
