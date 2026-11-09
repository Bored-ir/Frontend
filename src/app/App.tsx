import { useEffect } from 'react';

import { navigate, usePathname } from '../shared/hooks/usePathname';
import { GlassKitDemoPage } from './pages/GlassKitDemoPage';
import { UiKitDemoPage } from './pages/UiKitDemoPage';
import { HomePage } from '../features/home/HomePage';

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

  if (pathname === '/home') {
    return <HomePage/>
  }

  if (pathname === '/ui-kit-glass') {
    return <GlassKitDemoPage />;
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
