import { lazy, Suspense, useState } from 'react';
import type { BoardLocale } from '../../features/boards/types/board-types';

const ApiSprintBoardPage = lazy(() =>
  import('./ApiSprintBoardPage').then((module) => ({ default: module.ApiSprintBoardPage })),
);

const DemoSprintBoardPage = lazy(() =>
  import('./DemoSprintBoardPage').then((module) => ({ default: module.DemoSprintBoardPage })),
);

export function SprintBoardPage() {
  const params = new URLSearchParams(window.location.search);
  const [locale, setLocale] = useState<BoardLocale>(params.get('lang') === 'fa' ? 'fa' : 'en');
  const onLocale = () => setLocale((value) => (value === 'en' ? 'fa' : 'en'));
  return (
    <Suspense
      fallback={
        <main role="status" lang={locale} dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          {locale === 'fa' ? 'در حال بارگذاری برد…' : 'Loading board…'}
        </main>
      }
    >
      {params.get('mode') === 'demo' ? (
        <DemoSprintBoardPage locale={locale} onLocale={onLocale} />
      ) : (
        <ApiSprintBoardPage locale={locale} onLocale={onLocale} />
      )}
    </Suspense>
  );
}
