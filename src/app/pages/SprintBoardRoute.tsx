import { lazy, Suspense } from 'react';
import type { BoardLocale } from '../../features/boards/types/board-types';
import { useSession } from '../../shared/api/session';
import { navigate, useLocation, type SprintPage } from '../../shared/hooks/usePathname';
import { ToastProvider } from '../../shared/ui/feedback/Toast';
import { SessionGate } from '../layouts/SessionGate';

const ApiSprintBoardPage = lazy(() =>
  import('./ApiSprintBoardPage').then((module) => ({ default: module.ApiSprintBoardPage })),
);

const DemoSprintBoardPage = lazy(() =>
  import('./DemoSprintBoardPage').then((module) => ({ default: module.DemoSprintBoardPage })),
);

export function SprintBoardPage({
  route,
}: {
  route: { boardId: number; page: SprintPage } | null;
}) {
  const location = useLocation();
  const params = new URL(location, window.location.origin).searchParams;
  const session = useSession();
  const locale: BoardLocale =
    (params.get('lang') ?? localStorage.getItem('tak-ray-language')) === 'fa' ? 'fa' : 'en';
  const onLocale = () => {
    const next = locale === 'en' ? 'fa' : 'en';
    try {
      localStorage.setItem('tak-ray-language', next);
    } catch {
      // Locale still lives in the route when device preference storage is unavailable.
    }
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    navigate(url.pathname + url.search + url.hash, { replace: true });
  };
  if ((route || params.get('mode') !== 'demo') && session.status !== 'authenticated')
    return <SessionGate language={locale} expired={session.status === 'expired'} />;
  return (
    <ToastProvider>
      <Suspense
        fallback={
          <main role="status" lang={locale} dir={locale === 'fa' ? 'rtl' : 'ltr'}>
            {locale === 'fa' ? 'در حال بارگذاری برد…' : 'Loading board…'}
          </main>
        }
      >
        {!route && params.get('mode') === 'demo' ? (
          <DemoSprintBoardPage location={location} locale={locale} onLocale={onLocale} />
        ) : (
          <ApiSprintBoardPage
            route={route}
            location={location}
            locale={locale}
            onLocale={onLocale}
          />
        )}
      </Suspense>
    </ToastProvider>
  );
}
