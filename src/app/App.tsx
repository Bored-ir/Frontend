import { lazy, Suspense, useEffect } from 'react';

import { RetrospectivePreview } from '../features/retrospectives/dev/RetrospectivePreview';
import { BurndownPreview } from '../features/burndown/dev/BurndownPreview';
import { LoginPage } from '../features/auth/components/login/LoginPage';
import { ResetPasswordPage } from '../features/auth/components/reset-password/ResetPasswordPage';
import { SignupPage } from '../features/auth/components/signup/SignupPage';
import { navigate, parseSprintWorkspacePath, usePathname } from '../shared/hooks/usePathname';
import { GlassKitDemoPage } from './pages/GlassKitDemoPage';
import { UiKitDemoPage } from './pages/UiKitDemoPage';
const CatalogApp = lazy(() =>
  import('./layouts/CatalogApp').then((module) => ({ default: module.CatalogApp })),
);
import { ProfilePage } from '../features/profile/components/ProfilePage';
import { OtherUserProfilePage } from '../features/profile/components/OtherUserProfilePage';
import { HeaderPreviewPage } from './pages/header-preview/HeaderPreviewPage';

const SidebarPreviewPage = lazy(() =>
  import('./pages/sidebar-preview/SidebarPreviewPage').then((module) => ({
    default: module.SidebarPreviewPage,
  })),
);

const SprintBoardPage = lazy(() =>
  import('./pages/SprintBoardRoute').then((module) => ({ default: module.SprintBoardPage })),
);

/**
 * Lightweight client routing without a router package.
 */
export function App() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === '/' || pathname === '') {
      navigate('/login');
    }
  }, [pathname]);

  if (pathname === '/login' || pathname === '/' || pathname === '') {
    return <LoginPage />;
  }

  if (pathname === '/signup' || pathname === '/register') {
    return <SignupPage />;
  }

  if (pathname === '/reset-password' || pathname === '/forgot-password') {
    return <ResetPasswordPage />;
  }

  if (pathname === '/ui-kit') {
    return <UiKitDemoPage />;
  }

  const sprintWorkspace = parseSprintWorkspacePath(pathname);
  if (pathname === '/sprint-board' || sprintWorkspace) {
    return (
      <Suspense
        fallback={
          <main className="p-6 text-text" role="status">
            Loading sprint board…
          </main>
        }
      >
        <SprintBoardPage key={sprintWorkspace?.boardId ?? 'sprint-board'} route={sprintWorkspace} />
      </Suspense>
    );
  }

  if (
    pathname === '/home' ||
    pathname === '/workspaces' ||
    pathname.startsWith('/workspaces/') ||
    pathname === '/boards' ||
    pathname.startsWith('/boards/') ||
    pathname === '/notifications'
  ) {
    return (
      <Suspense
        fallback={
          <main role="status" className="p-6 text-text">
            Loading…
          </main>
        }
      >
        <CatalogApp />
      </Suspense>
    );
  }

  if (pathname === '/profile') {
    return <ProfilePage />;
  }

  const otherUserProfileMatch = pathname.match(/^\/users\/([^/]+)$/);
  if (otherUserProfileMatch?.[1]) {
    return <OtherUserProfilePage userId={otherUserProfileMatch[1]} />;
  }

  if (pathname === '/ui-kit-glass') {
    return <GlassKitDemoPage />;
  }

  if (pathname === '/ui-kit-header') {
    return <HeaderPreviewPage />;
  }

  if (pathname === '/ui-kit-sidebars') {
    return (
      <Suspense
        fallback={
          <main className="p-6 text-text" role="status">
            Loading sidebar designs…
          </main>
        }
      >
        <SidebarPreviewPage />
      </Suspense>
    );
  }

  if (import.meta.env.DEV && pathname === '/dev/retrospective') {
    return <RetrospectivePreview />;
  }

  if (import.meta.env.DEV && pathname === '/dev/burndown') {
    return <BurndownPreview />;
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-16 text-start">
      <h1 className="text-xl font-semibold text-text">Page not found</h1>
      <p className="mt-2 text-sm text-text-muted">
        Open{' '}
        <a className="text-primary underline" href="/login">
          /login
        </a>
        ,{' '}
        <a className="text-primary underline" href="/signup">
          /signup
        </a>
        ,{' '}
        <a className="text-primary underline" href="/reset-password">
          /reset-password
        </a>{' '}
        or the UI kit at{' '}
        <a className="text-primary underline" href="/ui-kit">
          /ui-kit
        </a>
        .
      </p>
    </main>
  );
}
