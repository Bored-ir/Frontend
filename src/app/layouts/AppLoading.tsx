import { readPreferredLanguage, tr, type Language } from '../../shared/config/locale';
import { isTheme, readInitialTheme } from '../../shared/config/theme';
import { useLocation } from '../../shared/hooks/usePathname';

export function AppLoading({
  board = false,
  language,
  signingOut = false,
}: {
  board?: boolean;
  language?: Language;
  signingOut?: boolean;
}) {
  const location = useLocation();
  const params = new URL(location, window.location.origin).searchParams;
  const locale = language ?? readPreferredLanguage(board ? params.get('lang') : null);
  const routeTheme = board ? params.get('theme') : null;
  const theme = isTheme(routeTheme) ? routeTheme : readInitialTheme();
  const message = signingOut
    ? tr(locale, 'Signing out…', 'در حال خروج…')
    : board
      ? tr(locale, 'Loading board…', 'در حال بارگذاری برد…')
      : tr(locale, 'Loading KarBoard…', 'در حال بارگذاری کاربُرد…');
  return (
    <main
      className="relative isolate grid min-h-dvh place-items-center bg-bg p-6 text-center"
      data-theme={theme}
      lang={locale}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      <div
        className="glass-showcase-backdrop pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />
      <p role="status" className="text-xl font-semibold leading-normal text-text-muted">
        {message}
      </p>
    </main>
  );
}
