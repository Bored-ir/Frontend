import { useEffect, useRef, useState } from 'react';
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
import { HomePage, CreateWorkspaceModal, type HomeDestination } from '../../features/home/home';
import { useWorkspaces, useCreateWorkspace } from '../../features/catalog/catalog';
import { WorkspacesPage } from '../../features/catalog/WorkspacesPage';
import { BoardsPage } from '../../features/catalog/BoardsPage';
import { WorkspacePage } from '../../features/catalog/WorkspacePage';
import { BoardLandingPage } from '../../features/catalog/BoardLandingPage';
import { CreateBoardModal } from '../../features/catalog/components/CreateBoardModal';
import { FavoritesProvider } from '../../features/favorites/favorites';
import { useProfile } from '../../features/profile/profile';
import { logout } from '../../features/auth/api/auth-api';
import '../../features/home/home-shell.css';
import './catalog-shell.css';
import { SessionGate } from './SessionGate';
import { ProfileDialog } from './ProfileDialog';
import { AppSidebar } from './AppSidebar';

function readLanguage(): Language {
  return localStorage.getItem('tak-ray-language') === 'fa' ? 'fa' : 'en';
}
export function CatalogApp() {
  const session = useSession();
  if (session.status !== 'authenticated') {
    const language = readLanguage();
    const expired = session.status === 'expired';
    return <SessionGate language={language} expired={expired} />;
  }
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
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardWorkspace, setBoardWorkspace] = useState<number>();
  const [resumeBoard, setResumeBoard] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profile = useProfile();
  const workspaces = useWorkspaces();
  const createWorkspace = useCreateWorkspace();
  const toast = useToast();
  const mainRef = useRef<HTMLElement>(null);
  const home = pathname === '/home';
  const workspaceMatch = /^\/workspaces\/([^/]+)$/.exec(pathname);
  const workspaceId = parseEntityId(workspaceMatch?.[1]);
  const boardMatch = /^\/boards\/([^/]+)$/.exec(pathname);
  const boardId = parseEntityId(boardMatch?.[1]);
  const currentWorkspace = workspaces.data?.find((workspace) => workspace.id === workspaceId);
  const copy = (en: string, fa: string) => tr(language, en, fa);
  const userName =
    profile.data?.display_name || profile.data?.user_display_name || copy('Account', 'حساب کاربری');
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
    try {
      await logout();
      navigate('/login');
    } catch {
      navigate('/login?logout=unconfirmed');
    }
  }
  function openBoard(workspace?: number) {
    setBoardWorkspace(workspace);
    setBoardOpen(true);
  }
  const activeId = home
    ? '/home'
    : pathname === '/boards/starred'
      ? '/boards/starred'
      : pathname.startsWith('/boards')
        ? '/boards'
        : '/workspaces';
  const sidebar = (
    <AppSidebar
      home={home}
      language={language}
      currentWorkspaceName={currentWorkspace?.name}
      workspaces={workspaces.data ?? []}
      userName={userName}
      activeId={activeId}
      loggingOut={loggingOut}
      onNavigate={go}
      onCreateWorkspace={() => {
        setMobileOpen(false);
        setWorkspaceOpen(true);
      }}
      onProfile={() => {
        setMobileOpen(false);
        setProfileOpen(true);
      }}
      onLogout={() => {
        void signOut();
      }}
    />
  );
  let content;
  if (home)
    content = (
      <HomePage
        language={language}
        onAction={homeAction}
        onCreateWorkspace={() => setWorkspaceOpen(true)}
      />
    );
  else if (pathname === '/workspaces')
    content = <WorkspacesPage language={language} onCreate={() => setWorkspaceOpen(true)} />;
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
  else if (boardId) content = <BoardLandingPage key={boardId} id={boardId} language={language} />;
  else
    content = <h1 className="text-xl font-semibold">{copy('Page not found', 'صفحه یافت نشد')}</h1>;
  return (
    <div
      className={`home-glass-scene text-text ${home ? '' : 'catalog-scene'}`}
      lang={language}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
    >
      {home && (
        <div
          aria-hidden="true"
          className="glass-showcase-backdrop pointer-events-none fixed inset-0 z-0"
        />
      )}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3"
      >
        {copy('Skip to content', 'رفتن به محتوا')}
      </a>
      <div className="home-layout">
        <div className="home-desktop-sidebar">{sidebar}</div>
        <div className="home-content-column">
          <div className="home-topbar">
            <Button
              className="home-mobile-navigation"
              variant="ghost"
              surface={home ? 'glass' : 'solid'}
              size="icon"
              aria-label={copy('Open navigation', 'باز کردن ناوبری')}
              onClick={() => setMobileOpen(true)}
            >
              <SidebarIcon className="size-5" />
            </Button>
            <Header
              variant={home ? 'glass' : 'compact'}
              surface={home ? 'glass' : 'solid'}
              theme={theme}
              language={language}
              onThemeToggle={toggleTheme}
              onLanguageToggle={() => setLanguage((value) => (value === 'en' ? 'fa' : 'en'))}
              user={{ name: userName }}
              onProfile={() => setProfileOpen(true)}
              onLogout={() => {
                void signOut();
              }}
              showNotifications={false}
              onSearch={(search) =>
                go(`/boards${search ? `?search=${encodeURIComponent(search)}` : ''}`)
              }
            />
          </div>
          <main
            id="main-content"
            ref={mainRef}
            tabIndex={-1}
            className="home-main min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 xl:px-8"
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
        className="home-mobile-sidebar-modal"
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
      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} language={language} />
    </div>
  );
}
