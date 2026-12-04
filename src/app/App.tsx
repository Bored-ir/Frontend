import { lazy, Suspense, useEffect } from 'react';

import { RetrospectivePreview } from '../features/retrospectives/dev/RetrospectivePreview';
import { BurndownPreview } from '../features/burndown/dev/BurndownPreview';
import { LoginPage } from '../features/auth/components/login/LoginPage';
import { ResetPasswordPage } from '../features/auth/components/reset-password/ResetPasswordPage';
import { SignupPage } from '../features/auth/components/signup/SignupPage';
import { navigate, parseSprintWorkspacePath, usePathname } from '../shared/hooks/usePathname';
import { useSession } from '../shared/api/session';
import { AppLoading } from './layouts/AppLoading';
import { ProfilePage } from '../features/profile/components/ProfilePage';
import { OtherUserProfilePage } from '../features/profile/components/OtherUserProfilePage';

const CatalogApp = lazy(() =>
  import('./layouts/CatalogApp').then((module) => ({ default: module.CatalogApp })),
);
const uiKitPreviews = import.meta.env.DEV
  ? (() => {
      const UiKitDemoPage = lazy(() =>
        import('./pages/UiKitDemoPage').then((module) => ({ default: module.UiKitDemoPage })),
      );
      const GlassKitDemoPage = lazy(() =>
        import('./pages/GlassKitDemoPage').then((module) => ({ default: module.GlassKitDemoPage })),
      );
      const HeaderPreviewPage = lazy(() =>
        import('./pages/header-preview/HeaderPreviewPage').then((module) => ({
          default: module.HeaderPreviewPage,
        })),
      );
      const SidebarPreviewPage = lazy(() =>
        import('./pages/sidebar-preview/SidebarPreviewPage').then((module) => ({
          default: module.SidebarPreviewPage,
        })),
      );
      return new Map([
        ['/ui-kit', <UiKitDemoPage />],
        ['/ui-kit-glass', <GlassKitDemoPage />],
        ['/ui-kit-header', <HeaderPreviewPage />],
        ['/ui-kit-sidebars', <SidebarPreviewPage />],
      ]);
    })()
  : undefined;

const SprintBoardPage = lazy(() =>
  import('./pages/SprintBoardRoute').then((module) => ({ default: module.SprintBoardPage })),
);

/**
 * Lightweight client routing without a router package.
 */
export function App() {
  const pathname = usePathname();
  const session = useSession();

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

  const sprintWorkspace = parseSprintWorkspacePath(pathname);
  if (pathname === '/sprint-board' || sprintWorkspace) {
    return (
      <Suspense fallback={<AppLoading board />}>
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
      <Suspense fallback={<AppLoading />}>
        <CatalogApp />
      </Suspense>
    );
  }

  if (pathname === '/profile') {
    return session.status === 'restoring' ? <AppLoading /> : <ProfilePage />;
  }

  const otherUserProfileMatch = pathname.match(/^\/users\/([^/]+)$/);
  if (otherUserProfileMatch?.[1]) {
    return session.status === 'restoring' ? (
      <AppLoading />
    ) : (
      <OtherUserProfilePage userId={otherUserProfileMatch[1]} />
    );
  }

  const uiKitPreview = uiKitPreviews?.get(pathname);
  if (uiKitPreview) {
    return <Suspense fallback={<AppLoading />}>{uiKitPreview}</Suspense>;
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
        </a>
        .
      </p>
    </main>
  );
}
