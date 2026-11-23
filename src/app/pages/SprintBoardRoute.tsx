import { lazy, Suspense, useState } from 'react';
import type { BoardLocale } from '../../features/boards/types/board-types';
import { useSession } from '../../shared/api/session';
import { navigate } from '../../shared/hooks/usePathname';
import { SessionGate } from '../layouts/SessionGate';

const ApiSprintBoardPage = lazy(() =>
  import('./ApiSprintBoardPage').then((module) => ({ default: module.ApiSprintBoardPage })),
);

const DemoSprintBoardPage = lazy(() =>
  import('./DemoSprintBoardPage').then((module) => ({ default: module.DemoSprintBoardPage })),
);

export function SprintBoardPage({ boardId }: { boardId?: number | undefined }) {
  const params = new URLSearchParams(window.location.search);
  const session = useSession();
  const [locale, setLocale] = useState<BoardLocale>(() =>
    (params.get('lang') ?? localStorage.getItem('tak-ray-language')) === 'fa' ? 'fa' : 'en',
  );
  const onLocale = () => {
    const next = locale === 'en' ? 'fa' : 'en';
    setLocale(next);
    try {
      localStorage.setItem('tak-ray-language', next);
    } catch {
      // Locale still lives in the route when device preference storage is unavailable.
    }
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    navigate(url.pathname + url.search, { replace: true });
  };
  if (
    (boardId !== undefined || params.get('mode') !== 'demo') &&
    session.status !== 'authenticated'
  )
    return <SessionGate language={locale} expired={session.status === 'expired'} />;
  return (
    <Suspense
      fallback={
        <main role="status" lang={locale} dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          {locale === 'fa' ? 'در حال بارگذاری برد…' : 'Loading board…'}
        </main>
      }
    >
      {boardId === undefined && params.get('mode') === 'demo' ? (
        <DemoSprintBoardPage locale={locale} onLocale={onLocale} />
      ) : (
        <ApiSprintBoardPage boardId={boardId} locale={locale} onLocale={onLocale} />
      )}
    </Suspense>
  );
}
