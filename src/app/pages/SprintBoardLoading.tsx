import { readPreferredLanguage, tr } from '../../shared/config/locale';
import { isTheme, readInitialTheme } from '../../shared/config/theme';
import { useLocation } from '../../shared/hooks/usePathname';

export function SprintBoardLoading() {
  const location = useLocation();
  const params = new URL(location, window.location.origin).searchParams;
  const locale = readPreferredLanguage(params.get('lang'));
  const theme = params.get('theme');
  return (
    <main
      className="relative isolate grid min-h-dvh place-items-center bg-bg p-6 text-center"
      data-theme={isTheme(theme) ? theme : readInitialTheme()}
      lang={locale}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      <div
        className="glass-showcase-backdrop pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />
      <p role="status" className="text-xl font-semibold leading-normal text-text-muted">
        {tr(locale, 'Loading board…', 'در حال بارگذاری برد…')}
      </p>
    </main>
  );
}
