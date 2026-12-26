import { useMemo, useState } from 'react';

import { demoCatalogHref, demoSprintHref } from './demo-href';
import { StarGlyph } from '../../features/catalog/components/FavoriteButton';
import { LandingHomeDashboard } from '../../features/landing/components/LandingHomeDashboard';
import {
  landingBoards,
  landingHomeBoards,
  landingHomeWorkspaces,
  landingWorkspaces,
} from '../../features/landing/landing-workspace-fixture';
import { CatalogHeading } from '../../features/catalog/components/CatalogHeading';
import { FavoriteButton } from '../../features/catalog/components/FavoriteButton';
import { FavoritesProvider } from '../../features/favorites/favorites';
import { useFavorites } from '../../features/favorites/favorites-context';
import { ToastProvider } from '../../shared/ui/feedback/Toast';
import { useToast } from '../../shared/ui/feedback/toast-context';
import { Header } from '../../shared/ui/navigation/Header';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { FloatingSidebar } from '../../shared/ui/navigation/FloatingSidebar';
import { createSidebarAccount } from '../../shared/ui/navigation/sidebar-account';
import { KarBoardMark } from '../../shared/ui/primitives/KarBoardMark';
import { Badge } from '../../shared/ui/primitives/Badge';
import { Button } from '../../shared/ui/primitives/Button';
import { SearchInput } from '../../shared/ui/primitives/Input';
import { EntityAccentIcon } from '../../shared/ui/entity-icons/EntityAccentIcon';
import {
  BoardIcon,
  ChevronLeftIcon,
  DashboardIcon,
  FolderIcon,
  PlusIcon,
  SidebarIcon,
} from '../../shared/ui/primitives/icons';
import { Modal } from '../../shared/ui/overlays/Modal';
import { Avatar } from '../../shared/ui/primitives/Avatar';
import { glassPanelClass } from '../../shared/ui/glass';
import { cn } from '../../shared/lib/cn';
import { navigate, useLocation } from '../../shared/hooks/usePathname';
import { useTheme } from '../../shared/hooks/useTheme';
import { isTheme } from '../../shared/config/theme';
import { readPreferredLanguage, tr, type Language } from '../../shared/config/locale';
import '../../features/catalog/catalog.css';
import '../layouts/catalog-shell.css';

const demoAccount = { name: 'Aria Chen', description: 'Staff Engineer · Sample' };
const sampleNow = new Date(2026, 10, 10, 12, 0, 0);

function DemoCatalogShell({ language, onLocale }: { language: Language; onLocale: () => void }) {
  const location = useLocation();
  const pathname = location.split('?')[0] ?? '/home';
  const queryTheme = new URL(location, window.location.origin).searchParams.get('theme');
  const { theme, toggleTheme } = useTheme(isTheme(queryTheme) ? queryTheme : undefined);
  const toast = useToast();
  const favorites = useFavorites();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [boardQuery, setBoardQuery] = useState('');
  const copy = (en: string, fa: string) => tr(language, en, fa);
  const starredIds = favorites.ids;
  const boardsHref = demoCatalogHref('/boards', location);
  const sprintHref = demoSprintHref(location);

  function go(path: string) {
    setMobileOpen(false);
    navigate(demoCatalogHref(path, location));
  }

  function explainDemoLimit() {
    toast.push({
      tone: 'info',
      title: copy('Sample demo', 'نمونه نمایشی'),
      description: copy(
        'Creating workspaces or boards needs an account. Sign up to keep your own work.',
        'ساخت فضای کاری یا برد به حساب نیاز دارد. برای نگه داشتن کار خود ثبت‌نام کنید.',
      ),
    });
  }

  const visibleBoards = useMemo(() => {
    const query = boardQuery.trim().toLowerCase();
    return landingBoards.filter((board) => {
      if (pathname === '/boards/starred' && !starredIds.includes(board.id)) return false;
      if (!query) return true;
      return board.name.toLowerCase().includes(query);
    });
  }, [boardQuery, pathname, starredIds]);

  const activeId =
    pathname === '/boards/starred'
      ? '/boards/starred'
      : pathname.startsWith('/boards')
        ? '/boards'
        : pathname.startsWith('/workspaces')
          ? '/workspaces'
          : '/home';
  const sidebar = (
    <FloatingSidebar
      className="app-sidebar catalog-sidebar"
      variant="glass"
      brand={{
        name: 'KarBoard',
        icon: <KarBoardMark />,
        href: demoCatalogHref('/home', location),
      }}
      activeId={activeId}
      groups={[
        {
          id: 'main',
          label: copy('Navigation', 'ناوبری'),
          items: [
            {
              id: '/home',
              href: demoCatalogHref('/home', location),
              label: copy('Home', 'خانه'),
              icon: <DashboardIcon />,
            },
            {
              id: '/workspaces',
              href: demoCatalogHref('/workspaces', location),
              label: copy('Workspaces', 'فضاهای کاری'),
              icon: <FolderIcon />,
            },
            {
              id: '/boards',
              href: boardsHref,
              label: copy('My Boards', 'بردهای من'),
              icon: <BoardIcon />,
            },
            {
              id: '/boards/starred',
              href: demoCatalogHref('/boards/starred', location),
              label: copy('Starred Boards', 'بردهای ستاره‌دار'),
              icon: <StarGlyph />,
            },
            {
              id: 'create-workspace',
              href: demoCatalogHref('/workspaces', location),
              label: copy('Create Workspace', 'ایجاد فضای کاری'),
              icon: <PlusIcon />,
            },
          ],
        },
        {
          id: 'exit',
          label: copy('Leave demo', 'خروج از نمونه'),
          items: [
            {
              id: 'landing',
              href: '/',
              label: copy('Landing page', 'صفحهٔ معرفی'),
              icon: <ChevronLeftIcon />,
            },
          ],
        },
      ]}
      onNavigate={(id) => {
        if (id === 'create-workspace') explainDemoLimit();
        else if (id === 'landing') {
          setMobileOpen(false);
          navigate('/');
        } else go(id);
      }}
      workspace={{
        name: copy('All Workspaces', 'همهٔ فضاهای کاری'),
        label: copy('Workspace', 'فضای کاری'),
        icon: <FolderIcon />,
        items: [
          {
            id: 'all',
            label: copy('All Workspaces', 'همهٔ فضاهای کاری'),
            onSelect: () => go('/workspaces'),
          },
          ...landingWorkspaces.map((workspace) => ({
            id: String(workspace.id),
            label: workspace.name,
            onSelect: () => go('/boards'),
          })),
        ],
      }}
      profile={createSidebarAccount(
        language,
        {
          ...demoAccount,
          description: tr(language, demoAccount.description, 'مهندس ارشد · نمونه'),
        },
        () => {
          setMobileOpen(false);
          setProfileOpen(true);
        },
      )}
      labels={{
        navigation: copy('Main navigation', 'ناوبری اصلی'),
        expand: copy('Expand', 'باز کردن'),
        collapse: copy('Collapse', 'بستن'),
      }}
    />
  );

  let content;
  if (pathname === '/home') {
    content = (
      <LandingHomeDashboard
        language={language}
        displayName={demoAccount.name}
        now={sampleNow}
        shortcuts={{
          workspaceCount: landingWorkspaces.length,
          boardCount: landingBoards.length,
          starredCount: starredIds.length,
        }}
        recents={{
          workspaces: landingHomeWorkspaces,
          boards: landingHomeBoards(starredIds),
        }}
        onAction={(destination) => {
          if (destination.type === 'workspaces') go('/workspaces');
          else if (destination.type === 'starred-boards') go('/boards/starred');
          else if (destination.type === 'workspace') go('/workspaces');
          else if (destination.type === 'board') navigate(sprintHref);
          else go('/boards');
        }}
        onCreateWorkspace={explainDemoLimit}
        onToggleStar={favorites.toggle}
      />
    );
  } else if (pathname === '/workspaces') {
    content = (
      <>
        <CatalogHeading
          title={copy('Workspaces', 'فضاهای کاری')}
          count={landingWorkspaces.length}
          action={
            <Button size="sm" onClick={explainDemoLimit}>
              {copy('Create Workspace', 'ایجاد فضای کاری')}
            </Button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {landingWorkspaces.map((workspace) => (
            <AppLink
              key={workspace.id}
              href={boardsHref}
              className={cn(
                'flex min-w-0 flex-col items-start rounded-lg p-3 wrap-anywhere transition-colors hover:bg-glass-strong focus-visible:outline-none focus-visible:shadow-focus',
                glassPanelClass,
              )}
            >
              <EntityAccentIcon iconId={workspace.iconId} />
              <h2 className="mt-3 text-sm font-semibold">
                <bdi>{workspace.name}</bdi>
              </h2>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-muted">
                <bdi>{workspace.description}</bdi>
              </p>
              <span className="mt-auto pt-3 text-xs text-text-muted">
                {workspace.boardCount} {copy('boards', 'برد')}
              </span>
            </AppLink>
          ))}
        </div>
      </>
    );
  } else {
    const starred = pathname === '/boards/starred';
    content = (
      <>
        <CatalogHeading
          title={
            starred ? copy('Starred Boards', 'بردهای ستاره‌دار') : copy('My Boards', 'بردهای من')
          }
          count={visibleBoards.length}
          action={
            <Button size="sm" onClick={explainDemoLimit}>
              {copy('Create Board', 'ایجاد برد')}
            </Button>
          }
        />
        <div className={cn('catalog-toolbar mb-4 rounded-lg p-3', glassPanelClass)}>
          <SearchInput
            surface="glass"
            aria-label={copy('Search boards', 'جست‌وجوی برد')}
            placeholder={copy('Search boards…', 'جست‌وجوی برد…')}
            value={boardQuery}
            onChange={(event) => setBoardQuery(event.target.value)}
            containerClassName="max-w-none flex-1"
          />
        </div>
        {visibleBoards.length ? (
          <div className={cn('divide-y divide-glass-border rounded-lg', glassPanelClass)}>
            {visibleBoards.map((board) => (
              <article
                key={board.id}
                className="relative flex min-w-0 flex-wrap items-center gap-3 p-3 wrap-anywhere transition-colors hover:bg-glass-strong sm:px-4"
              >
                <div className="flex min-w-0 flex-1 basis-40 items-start gap-2.5">
                  <EntityAccentIcon iconId={board.iconId ?? 1} size="row" />
                  <AppLink
                    href={sprintHref}
                    className="min-w-0 flex-1 rounded after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:shadow-focus"
                  >
                    <span className="block break-words text-sm font-semibold">
                      <bdi>{board.name}</bdi>
                    </span>
                    <span className="mt-1 line-clamp-2 text-xs text-text-muted">
                      <bdi>{board.description}</bdi>
                    </span>
                  </AppLink>
                </div>
                <div className="ms-auto flex flex-wrap items-center gap-2 text-xs text-text-muted">
                  {board.accessLabel && (
                    <Badge
                      tone={board.accessLabel === 'manageable' ? 'primary' : 'neutral'}
                      className="text-[11px]"
                    >
                      {board.accessLabel === 'manageable'
                        ? copy('Manageable', 'قابل مدیریت')
                        : copy('View only', 'فقط مشاهده')}
                    </Badge>
                  )}
                  {board.peopleCount !== undefined && (
                    <span>
                      {board.peopleCount} {copy('people', 'نفر')}
                    </span>
                  )}
                  {board.currentSprint !== undefined && (
                    <span>
                      {copy('Sprint', 'اسپرینت')} <bdi>{board.currentSprint}</bdi>
                    </span>
                  )}
                  <span className="relative z-10">
                    <FavoriteButton id={board.id} name={board.name} language={language} />
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-sm text-text-muted">
            {starred
              ? copy('No starred boards yet', 'هنوز برد ستاره‌داری ندارید')
              : copy('No matching boards', 'برد مطابقی یافت نشد')}
          </p>
        )}
      </>
    );
  }

  return (
    <div
      className="catalog-shell text-text"
      lang={language}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
    >
      <div
        aria-hidden="true"
        className="glass-showcase-backdrop pointer-events-none fixed inset-0 z-0"
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3"
      >
        {copy('Skip to content', 'رفتن به محتوا')}
      </a>
      <div className="catalog-shell-layout">
        <div className="app-sidebar-slot catalog-shell-sidebar">{sidebar}</div>
        <div className="catalog-shell-column">
          <div className="app-header-slot">
            <Button
              className="catalog-shell-mobile-navigation"
              variant="ghost"
              surface="glass"
              size="icon"
              aria-label={copy('Open navigation', 'باز کردن ناوبری')}
              onClick={() => setMobileOpen(true)}
            >
              <SidebarIcon className="size-5" />
            </Button>
            <Header
              variant="glass"
              theme={theme}
              language={language}
              onThemeToggle={toggleTheme}
              onLanguageToggle={onLocale}
              user={demoAccount}
              showNotifications={false}
              onSearch={() => go('/boards')}
            />
          </div>
          <main
            id="main-content"
            tabIndex={-1}
            className="catalog-shell-main min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 xl:px-8"
          >
            <div className="mx-auto w-full max-w-[1600px]">{content}</div>
          </main>
        </div>
      </div>
      <Modal
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={copy('Navigation', 'ناوبری')}
        size="small"
        surface="glass"
        className="catalog-shell-mobile-sidebar"
      >
        {sidebar}
      </Modal>
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={copy('View profile', 'مشاهدهٔ پروفایل')}
        size="small"
      >
        <div className="flex items-center gap-3">
          <Avatar name={demoAccount.name} />
          <div>
            <strong>{demoAccount.name}</strong>
            <p className="text-sm text-text-muted">
              {tr(language, demoAccount.description, 'مهندس ارشد · نمونه')}
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function DemoCatalogPage() {
  const location = useLocation();
  const params = new URL(location, window.location.origin).searchParams;
  const language = readPreferredLanguage(params.get('lang'));
  const onLocale = () => {
    const next = language === 'en' ? 'fa' : 'en';
    try {
      localStorage.setItem('tak-ray-language', next);
    } catch {
      // Locale still lives in the route when device preference storage is unavailable.
    }
    const url = new URL(window.location.href);
    url.searchParams.set('mode', 'demo');
    url.searchParams.set('lang', next);
    navigate(url.pathname + url.search + url.hash, { replace: true });
  };

  return (
    <FavoritesProvider accountId={null}>
      <ToastProvider>
        <DemoCatalogShell language={language} onLocale={onLocale} />
      </ToastProvider>
    </FavoritesProvider>
  );
}
