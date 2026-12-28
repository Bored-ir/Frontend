import { lazy, Suspense } from 'react';

import { LoginPage } from '../features/auth/components/login/LoginPage';
import { parseSprintWorkspacePath, useLocation } from '../shared/hooks/usePathname';
import { isDemoLocation } from './pages/demo-href';
import { AppLoading } from './layouts/AppLoading';
import { SprintBoardPage } from './pages/SprintBoardRoute';

const LandingPage = lazy(() =>
  import('../features/landing/LandingPage').then((module) => ({ default: module.LandingPage })),
);

const InvitationPage = lazy(() =>
  import('./pages/InvitationPage').then((m) => ({ default: m.InvitationPage })),
);
const SignupPage = lazy(() =>
  import('../features/auth/components/signup/SignupPage').then((m) => ({ default: m.SignupPage })),
);
const ResetPasswordPage = lazy(() =>
  import('../features/auth/components/reset-password/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);

const CatalogApp = lazy(() =>
  import('./layouts/CatalogApp').then((module) => ({ default: module.CatalogApp })),
);
const uiKitPreviews = import.meta.env.DEV
  ? (() => {
      const RetrospectivePreview = lazy(() =>
        import('../features/retrospectives/dev/RetrospectivePreview').then((m) => ({
          default: m.RetrospectivePreview,
        })),
      );
      const BurndownPreview = lazy(() =>
        import('../features/burndown/dev/BurndownPreview').then((m) => ({
          default: m.BurndownPreview,
        })),
      );
      const UiKitDemoPage = lazy(() =>
        import('./pages/UiKitDemoPage').then((module) => ({ default: module.UiKitDemoPage })),
      );
      const TrelloThemeShowcase = lazy(() =>
        import('./pages/UiKitDemoPage').then((module) => ({ default: module.TrelloThemeShowcase })),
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
        ['/dev/retrospective', <RetrospectivePreview />],
        ['/dev/burndown', <BurndownPreview />],
        ['/ui-kit', <UiKitDemoPage />],
        ['/dev/trello-theme', <TrelloThemeShowcase />],
        ['/ui-kit-glass', <GlassKitDemoPage />],
        ['/ui-kit-header', <HeaderPreviewPage />],
        ['/ui-kit-sidebars', <SidebarPreviewPage />],
      ]);
    })()
  : undefined;

const DemoCatalogPage = lazy(() =>
  import('./pages/DemoCatalogPage').then((module) => ({ default: module.DemoCatalogPage })),
);

/**
 * Lightweight client routing without a router package.
 */
export function App() {
  const location = useLocation();
  const pathname = location.split('?')[0] ?? '/';
  const demoCatalog =
    isDemoLocation(location) &&
    (pathname === '/home' ||
      pathname === '/workspaces' ||
      pathname === '/boards' ||
      pathname === '/boards/starred');

  if (pathname === '/' || pathname === '') {
    return (
      <Suspense fallback={<AppLoading />}>
        <LandingPage />
      </Suspense>
    );
  }

  if (demoCatalog) {
    return (
      <Suspense fallback={<AppLoading />}>
        <DemoCatalogPage />
      </Suspense>
    );
  }

  if (pathname === '/login') {
    return <LoginPage />;
  }

  if (pathname === '/invite' || pathname.startsWith('/invite/')) {
    return (
      <Suspense fallback={<AppLoading />}>
        <InvitationPage key={pathname} path={pathname} />
      </Suspense>
    );
  }

  if (pathname === '/signup' || pathname === '/register') {
    return (
      <Suspense fallback={<AppLoading />}>
        <SignupPage />
      </Suspense>
    );
  }

  if (pathname === '/reset-password' || pathname === '/forgot-password') {
    return (
      <Suspense fallback={<AppLoading />}>
        <ResetPasswordPage />
      </Suspense>
    );
  }

  const sprintWorkspace = parseSprintWorkspacePath(pathname);
  if (pathname === '/sprint-board' || sprintWorkspace) {
    return (
      <SprintBoardPage key={sprintWorkspace?.boardId ?? 'sprint-board'} route={sprintWorkspace} />
    );
  }

  if (
    pathname === '/home' ||
    pathname === '/profile' ||
    /^\/users\/[^/]+\/?$/.test(pathname) ||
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

  const uiKitPreview = uiKitPreviews?.get(pathname);
  if (uiKitPreview) {
    return <Suspense fallback={<AppLoading />}>{uiKitPreview}</Suspense>;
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
