import { tr, type Language } from '../../shared/config/locale';
import { AppLink } from '../../shared/ui/navigation/AppLink';
export function SessionGate({ language, expired }: { language: Language; expired: boolean }) {
  return (
    <main
      lang={language}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      className="mx-auto max-w-lg space-y-4 px-6 py-20 text-text"
    >
      <h1 className="text-2xl font-semibold">
        {expired
          ? tr(language, 'Your session has expired', 'نشست شما منقضی شده است')
          : tr(language, 'Log in to KarBoard', 'ورود به کاربورد')}
      </h1>
      <p className="text-sm text-text-muted">
        {tr(
          language,
          'Please log in to access your workspaces and boards. A page reload requires login with this memory-only session.',
          'برای دسترسی به فضاهای کاری و بردها وارد شوید. پس از بارگذاری مجدد صفحه، ورود دوباره لازم است.',
        )}
      </p>
      <AppLink
        className="inline-flex rounded-control bg-primary px-4 py-2 text-sm text-on-primary focus-visible:shadow-focus"
        href={`/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`}
      >
        {tr(language, 'Log in', 'ورود')}
      </AppLink>
    </main>
  );
}
