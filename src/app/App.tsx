import { lazy, Suspense, useEffect } from 'react';

import { navigate, usePathname } from '../shared/hooks/usePathname';
import { GlassKitDemoPage } from './pages/GlassKitDemoPage';
import { UiKitDemoPage } from './pages/UiKitDemoPage';
import { ProfilePage } from '../features/profile/components/ProfilePage';
import { OtherUserProfilePage } from '../features/profile/components/OtherUserProfilePage';

const SidebarPreviewPage = lazy(() =>
  import('./pages/sidebar-preview/SidebarPreviewPage').then((module) => ({
    default: module.SidebarPreviewPage,
  })),
);

/**
 * Lightweight client routing without a router package.
 * Product auth pages are not present in this repo yet and are left untouched.
 */
export function App() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === '/' || pathname === '') {
      navigate('/ui-kit');
    }
  }, [pathname]);

  if (pathname === '/ui-kit' || pathname === '/' || pathname === '') {
    return <UiKitDemoPage />;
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

  return (
    <main className="mx-auto max-w-lg px-6 py-16 text-start">
      <h1 className="text-xl font-semibold text-text">Page not found</h1>
      <p className="mt-2 text-sm text-text-muted">
        Open the UI kit at{' '}
        <a className="text-primary underline" href="/ui-kit">
          /ui-kit
        </a>
        .
      </p>
    </main>
  );
}
