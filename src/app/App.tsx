import { useEffect } from 'react';

import { LoginPage } from '../features/auth/components/login/LoginPage';
import { ResetPasswordPage } from '../features/auth/components/reset-password/ResetPasswordPage';
import { SignupPage } from '../features/auth/components/signup/SignupPage';
import { navigate, usePathname } from '../shared/hooks/usePathname';
import { GlassKitDemoPage } from './pages/GlassKitDemoPage';
import { UiKitDemoPage } from './pages/UiKitDemoPage';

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

  if (pathname === '/ui-kit-glass') {
    return <GlassKitDemoPage />;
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
