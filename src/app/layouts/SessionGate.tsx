import { useEffect } from 'react';
import { useSession } from '../../shared/api/session';
import { tr, type Language } from '../../shared/config/locale';
import { navigate, useLocation } from '../../shared/hooks/usePathname';
import { AppLink } from '../../shared/ui/navigation/AppLink';

export function SessionGate({ language }: { language: Language }) {
  const { status } = useSession();
  const location = useLocation();
  const loginUrl = `/login?returnTo=${encodeURIComponent(location)}`;
  useEffect(() => {
    if (status === 'anonymous' && location === window.location.pathname + window.location.search)
      navigate(loginUrl, { replace: true });
  }, [status, location, loginUrl]);

  if (status !== 'expired') {
    return (
      <main
        role="status"
        lang={language}
        dir={language === 'fa' ? 'rtl' : 'ltr'}
        className="mx-auto max-w-lg px-6 py-20 text-text"
      >
        {status === 'signing-out'
          ? tr(language, 'Signing out…', 'در حال خروج…')
          : tr(language, 'Checking your session…', 'در حال بررسی نشست شما…')}
      </main>
    );
  }

  return (
    <main
      lang={language}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      className="mx-auto max-w-lg space-y-4 px-6 py-20 text-text"
    >
      <h1 className="text-2xl font-semibold">
        {tr(language, 'Your session has expired', 'نشست شما منقضی شده است')}
      </h1>
      <p className="text-sm text-text-muted">
        {tr(
          language,
          'Please log in to access your workspaces and boards.',
          'برای دسترسی به فضاهای کاری و بردها وارد شوید.',
        )}
      </p>
      <AppLink
        className="inline-flex rounded-control bg-primary px-4 py-2 text-sm text-on-primary focus-visible:shadow-focus"
        href={loginUrl}
      >
        {tr(language, 'Log in', 'ورود')}
      </AppLink>
    </main>
  );
}
