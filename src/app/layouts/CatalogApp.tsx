import { LoadingStatus } from '../../shared/ui/feedback/LoadingStatus';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { getSession, useSession } from '../../shared/api/session';
import { tr, type Language } from '../../shared/config/locale';
import { useTheme } from '../../shared/hooks/useTheme';
import { navigate, parseEntityId, useLocation } from '../../shared/hooks/usePathname';
import { Header } from '../../shared/ui/navigation/Header';
import { Button } from '../../shared/ui/primitives/Button';
import { SidebarIcon } from '../../shared/ui/primitives/icons';
import { Modal } from '../../shared/ui/overlays/Modal';
import { ToastProvider } from '../../shared/ui/feedback/Toast';
import { useToast } from '../../shared/ui/feedback/toast-context';
import { CreateWorkspaceModal, type HomeDestination } from '../../features/home/home';
import { useWorkspaces, useCreateWorkspace } from '../../features/catalog/catalog';
import { CreateBoardModal } from '../../features/catalog/components/CreateBoardModal';
import { FavoritesProvider } from '../../features/favorites/favorites';
import { useProfileIdentity, useProfileTemplate } from '../../features/profile/profile';
import type { ProfileTheme, Theme } from '../../shared/config/theme';
import { logout } from '../../features/auth/auth';
import './catalog-shell.css';
import { SessionGate } from './SessionGate';
import { ProfileDialog } from './ProfileDialog';
import { AppSidebar } from './AppSidebar';

const HomePage = lazy(() =>
  import('../../features/home/HomePage').then((m) => ({ default: m.HomePage })),
);
const WorkspacesPage = lazy(() =>
  import('../../features/catalog/WorkspacesPage').then((m) => ({ default: m.WorkspacesPage })),
);
const BoardsPage = lazy(() =>
  import('../../features/catalog/BoardsPage').then((m) => ({ default: m.BoardsPage })),
);
const WorkspacePage = lazy(() =>
  import('../../features/catalog/WorkspacePage').then((m) => ({ default: m.WorkspacePage })),
);
const ProfilePage = lazy(() =>
  import('../../features/profile/components/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const OtherUserProfilePage = lazy(() =>
  import('../../features/profile/components/OtherUserProfilePage').then((m) => ({
    default: m.OtherUserProfilePage,
  })),
);
const NotificationsPage = lazy(() =>
  import('../../features/notification/pages/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  })),
);

function readLanguage(): Language {
  return localStorage.getItem('tak-ray-language') === 'fa' ? 'fa' : 'en';
}
export function CatalogApp() {
  const session = useSession();
  if (session.status !== 'authenticated') return <SessionGate language={readLanguage()} />;
  return (
    <FavoritesProvider key={session.revision} accountId={session.accountId}>
      <ToastProvider>
        <AuthenticatedShell />
      </ToastProvider>
    </FavoritesProvider>
  );
}
function AuthenticatedShell() {
  const session = useSession();
  const location = useLocation();
  const pathname = location.split('?')[0] ?? '/home';
  const [language, setLanguage] = useState<Language>(readLanguage);
  const themePreferences = useProfileTemplate();
  const { theme, setTheme } = useTheme(themePreferences.themeMode);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardWorkspace, setBoardWorkspace] = useState<number>();
  const [resumeBoard, setResumeBoard] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const identity = useProfileIdentity(language);
  const workspaces = useWorkspaces();
  const createWorkspace = useCreateWorkspace();
  const toast = useToast();
  const mainRef = useRef<HTMLElement>(null);
  const reportedPreferenceError = useRef<Error | null>(null);
  const home = pathname === '/home';
  const memberProfileMatch = /^\/users\/([^/]+)\/?$/.exec(pathname);
  const workspaceMatch = /^\/workspaces\/([^/]+)\/?$/.exec(pathname);
  const workspaceId = parseEntityId(workspaceMatch?.[1]);
  const currentWorkspace = workspaces.data?.find((workspace) => workspace.id === workspaceId);
  const copy = (en: string, fa: string) => tr(language, en, fa);
  useEffect(() => {
    if (!themePreferences.error) {
      reportedPreferenceError.current = null;
      return;
    }
    if (reportedPreferenceError.current === themePreferences.error) return;
    reportedPreferenceError.current = themePreferences.error;
    toast.push({
      tone: 'error',
      title: tr(language, 'Unable to load theme preferences', 'بارگیری ترجیح‌های تم ناموفق بود'),
    });
  }, [themePreferences.error, toast, language]);
  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0 });
  }, [pathname]);
  function go(to: string) {
    navigate(to);
    setMobileOpen(false);
  }
  function homeAction(destination: HomeDestination) {
    switch (destination.type) {
      case 'workspaces':
        go('/workspaces');
        break;
      case 'boards':
        go('/boards');
        break;
      case 'starred-boards':
        go('/boards/starred');
        break;
      case 'workspace':
        go(`/workspaces/${destination.workspaceId}`);
        break;
      case 'board':
        go(`/boards/${destination.boardId}`);
        break;
    }
  }
  async function signOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    const { revision } = getSession();
    let destination = '/login';
    try {
      await logout();
    } catch {
      destination = '/login?logout=unconfirmed';
    }
    if (getSession().revision === revision + 1) navigate(destination);
  }
  function openBoard(workspace?: number) {
    setBoardWorkspace(workspace);
    setBoardOpen(true);
  }
  async function saveThemePreferences(profileTheme: ProfileTheme, mode: Theme) {
    try {
      await themePreferences.update(profileTheme, mode);
      return true;
    } catch {
      toast.push({
        tone: 'error',
        title: copy('Unable to save theme preferences', 'ذخیرهٔ ترجیح‌های تم ناموفق بود'),
      });
      return false;
    }
  }
  function toggleThemePreference() {
    const previous = theme;
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    void saveThemePreferences(themePreferences.profileTheme, next).then((saved) => {
      if (!saved) setTheme(previous);
    });
  }
  function selectProfileTheme(profileTheme: ProfileTheme) {
    void saveThemePreferences(profileTheme, theme);
  }
  const activeId =
    pathname === '/profile' || memberProfileMatch
      ? ''
      : home
        ? '/home'
        : pathname === '/boards/starred'
          ? '/boards/starred'
          : pathname.startsWith('/boards')
            ? '/boards'
            : '/workspaces';
  const sidebar = (
    <AppSidebar
      language={language}
      currentWorkspaceName={currentWorkspace?.name}
      workspaces={workspaces.data ?? []}
      account={{ ...identity, loggingOut, onLogout: () => void signOut() }}
      activeId={activeId}
      onNavigate={go}
      onCreateWorkspace={() => {
        setMobileOpen(false);
        setWorkspaceOpen(true);
      }}
      onProfile={() => {
        setMobileOpen(false);
        go('/profile');
      }}
    />
  );
  let content;
  if (pathname === '/profile') content = <ProfilePage embedded language={language} />;
  else if (memberProfileMatch?.[1])
    content = <OtherUserProfilePage embedded language={language} userId={memberProfileMatch[1]} />;
  else if (home)
    content = (
      <HomePage
        language={language}
        onAction={homeAction}
        onCreateWorkspace={() => setWorkspaceOpen(true)}
      />
    );
  else if (pathname === '/workspaces')
    content = <WorkspacesPage language={language} onCreate={() => setWorkspaceOpen(true)} />;
  else if (pathname === '/notifications') content = <NotificationsPage language={language} />;
  else if (pathname === '/boards' || pathname === '/boards/starred')
    content = (
      <BoardsPage
        language={language}
        starred={pathname === '/boards/starred'}
        onCreate={() => openBoard()}
      />
    );
  else if (workspaceId)
    content = (
      <WorkspacePage
        key={workspaceId}
        id={workspaceId}
        language={language}
        onCreate={() => openBoard(workspaceId)}
      />
    );
  else
    content = <h1 className="text-xl font-semibold">{copy('Page not found', 'صفحه یافت نشد')}</h1>;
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
              profileTheme={themePreferences.profileTheme}
              themeControlsDisabled={
                !themePreferences.isReady ||
                themePreferences.isLoading ||
                themePreferences.isError ||
                themePreferences.isUpdating
              }
              onProfileThemeChange={selectProfileTheme}
              language={language}
              onThemeToggle={toggleThemePreference}
              onLanguageToggle={() => setLanguage((value) => (value === 'en' ? 'fa' : 'en'))}
              user={identity}
              onLogout={() => {
                void signOut();
              }}
              showNotifications
              onSearch={(search) =>
                go(`/boards${search ? `?search=${encodeURIComponent(search)}` : ''}`)
              }
            />
          </div>
          <main
            id="main-content"
            ref={mainRef}
            tabIndex={-1}
            className="catalog-shell-main min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 xl:px-8"
          >
            <div className="mx-auto w-full max-w-[1600px]">
              <Suspense fallback={<LoadingStatus language={language} />}>{content}</Suspense>
            </div>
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
      <CreateWorkspaceModal
        open={workspaceOpen}
        onClose={() => {
          setWorkspaceOpen(false);
          if (resumeBoard) {
            setResumeBoard(false);
            setBoardOpen(true);
          }
        }}
        language={language}
        onCreate={async (values) => {
          const created = await createWorkspace.mutateAsync({
            name: values.name,
            description: values.description,
            icon_id: values.iconId,
          });
          if (getSession().revision !== session.revision)
            throw new DOMException('Session changed', 'AbortError');
          toast.push({ title: copy('Workspace created', 'فضای کاری ایجاد شد'), tone: 'success' });
          if (resumeBoard) setBoardWorkspace(created.id);
          go('/workspaces');
        }}
      />
      {boardOpen && (
        <CreateBoardModal
          key={boardWorkspace ?? 'choose'}
          open
          workspaceId={boardWorkspace}
          language={language}
          onClose={() => setBoardOpen(false)}
          onCreated={(id) => {
            setBoardOpen(false);
            toast.push({ title: copy('Board created', 'برد ایجاد شد'), tone: 'success' });
            go(`/boards/${id}`);
          }}
          onCreateWorkspace={() => {
            setBoardOpen(false);
            setResumeBoard(true);
            setWorkspaceOpen(true);
          }}
        />
      )}
      <ProfileDialog
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        language={language}
        identity={identity}
      />
    </div>
  );
}
