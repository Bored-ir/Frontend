import { useEffect, useState } from 'react';
import {
  CalendarIcon,
  DashboardIcon,
  BoardIcon,
  FolderIcon,
  SidebarIcon,
} from '../../shared/ui/primitives/icons';
import { Header } from '../../shared/ui/navigation/Header';
import { FloatingSidebar } from '../../shared/ui/navigation/FloatingSidebar';
import type { SidebarGroup } from '../../shared/ui/navigation/sidebar-types';
import { Button } from '../../shared/ui/primitives/Button';
import { Modal } from '../../shared/ui/overlays/Modal';
import { readInitialTheme, type Theme } from '../../shared/config/theme';
import { CreateWorkspaceModal } from './components/CreateWorkspaceModal';
import { RecentBoards, RecentWorkspaces, ShortcutSection } from './components/HomeSections';
import { homeMockData } from './api/mock-home-data';
import { homeCopy, type HomeLanguage } from './lib/home-copy';
import { getGreetingPeriod } from './lib/get-greeting-period';
import type { Board, HomeAction, Workspace } from './types/home';
import type { EntityIconId } from '../../shared/ui/entity-icons/entity-icon-registry';
import './home-shell.css';

export type HomePageProps = { onAction?: HomeAction };

function pageDate(now: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(now);
}

function initialLanguage(): HomeLanguage {
  return window.localStorage.getItem('tak-ray-language') === 'fa' ? 'fa' : 'en';
}

export function HomePage({ onAction }: HomePageProps) {
  const [boards, setBoards] = useState<Board[]>(homeMockData.boards);
  const [workspaces, setWorkspaces] = useState<Workspace[]>(homeMockData.workspaces);
  const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const [language, setLanguage] = useState<HomeLanguage>(initialLanguage);
  const copy = homeCopy[language];
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const starredCount = boards.filter((board) => board.starred).length;

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  function act(destination: Parameters<HomeAction>[0]) {
    onAction?.(destination);
  }

  function toggleStar(boardId: string) {
    setBoards((current) =>
      current.map((board) =>
        board.id === boardId ? { ...board, starred: !board.starred } : board,
      ),
    );
  }

  function createWorkspace(values: { name: string; description: string; iconId: EntityIconId }) {
    const workspace: Workspace = {
      id: `workspace-${Date.now()}`,
      name: values.name,
      iconId: values.iconId,
      boardCount: 0,
      lastVisitedAt: new Date().toISOString(),
    };
    setWorkspaces((current) => [workspace, ...current]);
    act({ type: 'create-workspace', ...values });
  }

  const sidebarGroups: readonly SidebarGroup[] = [
    {
      id: 'main',
      label: copy.navigation,
      items: [
        { id: 'dashboard', label: copy.dashboard, href: '/home', icon: <DashboardIcon /> },
        {
          id: 'workspaces',
          label: copy.workspaces,
          href: '#recent-workspaces-heading',
          icon: <FolderIcon />,
        },
        {
          id: 'boards',
          label: copy.boardsNav,
          href: '#recent-boards-heading',
          icon: <BoardIcon />,
        },
      ],
    },
  ];

  const sidebar = (
    <FloatingSidebar
      variant="glass"
      brand={{ name: 'KarBoard', icon: <BoardIcon /> }}
      groups={sidebarGroups}
      activeId="dashboard"
      onNavigate={(id) => {
        if (id === 'boards') {
          act({ type: 'boards' });
          document.getElementById('recent-boards-heading')?.scrollIntoView({ behavior: 'smooth' });
        } else if (id === 'workspaces') {
          act({ type: 'workspaces' });
          document
            .getElementById('recent-workspaces-heading')
            ?.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        setMobileNavigationOpen(false);
      }}
      workspace={{
        name: copy.workspaces,
        label: copy.workspaceLabel,
        icon: <FolderIcon />,
        items: [
          {
            id: 'workspaces',
            label: copy.allWorkspaces,
            onSelect: () => act({ type: 'workspaces' }),
          },
        ],
      }}
      profile={{
        name: homeMockData.userName,
        description: copy.profileDescription,
        menuLabel: copy.profileMenu,
        items: [],
      }}
      labels={{ navigation: copy.navigation, expand: copy.expand, collapse: copy.collapse }}
    />
  );

  return (
    <div
      className="home-glass-scene text-text"
      lang={language}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
    >
      <div
        aria-hidden="true"
        className="glass-showcase-backdrop pointer-events-none fixed inset-0 z-0"
      />
      <div className="home-layout">
        <div className="home-desktop-sidebar">{sidebar}</div>
        <div className="home-content-column">
          <div className="home-topbar">
            <Button
              className="home-mobile-navigation"
              variant="ghost"
              surface="glass"
              size="icon"
              aria-label={copy.mobileNavigation}
              onClick={() => setMobileNavigationOpen(true)}
            >
              <SidebarIcon className="size-5" />
            </Button>
            <Header
              variant="glass"
              surface="glass"
              theme={theme}
              language={language}
              user={{ name: homeMockData.userName }}
              onThemeToggle={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
              onLanguageToggle={() => setLanguage((current) => (current === 'en' ? 'fa' : 'en'))}
            />
          </div>
          <main className="home-main min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
            <div className="mx-auto w-full max-w-[1600px]">
              <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-[32px]">
                    {copy.greetings[getGreetingPeriod(now)]}, {homeMockData.userName}
                  </h1>
                  <p className="mt-1 text-sm text-text-muted">{copy.subtitle}</p>
                </div>
                <div
                  aria-label={pageDate(now, locale)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-glass-border bg-glass px-2.5 py-1 text-[13px] text-text shadow-glass backdrop-blur-glass"
                >
                  <CalendarIcon className="size-3.5 text-warning-foreground" />
                  {pageDate(now, locale)}
                </div>
              </header>

              <ShortcutSection
                language={language}
                workspaceCount={workspaces.length}
                boardCount={homeMockData.boardCount}
                starredCount={starredCount}
                onAction={act}
                onCreateWorkspace={() => setCreateWorkspaceOpen(true)}
              />
              <RecentWorkspaces
                workspaces={workspaces}
                now={now}
                onAction={act}
                language={language}
              />
              <RecentBoards
                boards={boards}
                now={now}
                onAction={act}
                onToggleStar={toggleStar}
                language={language}
              />
            </div>
          </main>
        </div>
      </div>
      <Modal
        open={mobileNavigationOpen}
        onClose={() => setMobileNavigationOpen(false)}
        title={copy.mobileNavigation}
        size="small"
        surface="glass"
        className="home-mobile-sidebar-modal"
      >
        {sidebar}
      </Modal>
      <CreateWorkspaceModal
        open={createWorkspaceOpen}
        onClose={() => setCreateWorkspaceOpen(false)}
        onCreate={createWorkspace}
        language={language}
      />
    </div>
  );
}
