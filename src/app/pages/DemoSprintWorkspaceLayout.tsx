import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { type SprintBoardTopbarControls } from '../../features/boards/components/SprintBoardHeader';
import { DemoSprintBoardTopbar, type DemoSprintSearchControls } from './DemoSprintBoardTopbar';
import {
  SprintBoardMobileNavigation,
  type SprintBoardMobileActions,
} from '../../features/boards/components/SprintBoardMobileNavigation';
import type { SprintSidebarSelection } from '../../features/boards/components/SprintBoardNavigation';
import { useBoardMedia } from '../../features/boards/hooks/useBoardMedia';
import type { SidebarAccount } from '../../shared/ui/navigation/sidebar-types';
import type { BoardLocale } from '../../features/boards/types/board-types';
import type { ProfileTheme, Theme } from '../../shared/config/theme';
import { DemoSprintBoardNavigation, type DemoSprintNavigation } from './DemoSprintBoardNavigation';
import '../styles/sprint-board.css';
import '../styles/sprint-board-navigation.css';

export type DemoSprintWorkspaceChrome = {
  account: SidebarAccount;
  apiMode: boolean;
  locale: BoardLocale;
  navigation: DemoSprintNavigation;
  theme: Theme;
  profileTheme?: ProfileTheme;
  themeControlsDisabled?: boolean;
  title: string;
  sprint: SprintSidebarSelection;
  brandHref: string;
  onLocale: () => void;
  onProfile: () => void;
  onProfileThemeChange?: (theme: ProfileTheme) => void;
  onTheme: () => void;
};

export function DemoSprintWorkspaceLayout({
  account,
  locale,
  navigation,
  theme,
  profileTheme,
  themeControlsDisabled,
  title,
  sprint,
  brandHref,
  onLocale,
  onProfile,
  onProfileThemeChange,
  onTheme,
  children,
  overlays,
  boardControls,
  searchControls,
  searchRef,
  boardActions,
  onEscape,
}: DemoSprintWorkspaceChrome & {
  children: ReactNode;
  overlays?: ReactNode;
  boardControls?: SprintBoardTopbarControls;
  searchControls?: DemoSprintSearchControls;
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
      <DemoSprintBoardNavigation
        open={open}
        locale={locale}
        sprint={sprint}
        account={account}
        navigation={navigation}
        brandHref={brandHref}
        presentation={drawer ? 'drawer' : 'inline'}
        onOpen={() => {
          setOpen(true);
          toggleRef.current?.focus({ preventScroll: true });
        }}
        onClose={closeNavigation}
        onProfile={onProfile}
      />
      <div className="sprint-app-main">
        <DemoSprintBoardTopbar
          navigationToggleRef={toggleRef}
          searchRef={searchRef}
          user={account}
          boardControls={boardControls}
          searchControls={searchControls}
          locale={locale}
          theme={theme}
          brandHref={brandHref}
          {...(profileTheme ? { profileTheme } : {})}
          {...(themeControlsDisabled !== undefined ? { themeControlsDisabled } : {})}
          {...(onProfileThemeChange ? { onProfileThemeChange } : {})}
          navigationOpen={open}
          onNavigation={toggleNavigation}
          onTheme={onTheme}
          onLocale={onLocale}
          onProfile={onProfile}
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
          navigationOpen={open}
          onNavigation={toggleNavigation}
        />
      </div>
      {overlays}
    </div>
  );
}
