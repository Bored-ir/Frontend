import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import authDarkWaves from '../../assets/images/auth-dark-waves.jpg';
import { AuthLanguageToggle } from '../../features/auth/components/AuthLanguageToggle';
import { AuthThemeToggle } from '../../features/auth/components/AuthThemeToggle';
import { KarBoardLogo } from '../../features/auth/components/login/KarBoardLogo';
import { LoginWaveBackground } from '../../features/auth/components/login/LoginWaveBackground';
import { useAuthLanguage } from '../../features/auth/hooks/useAuthLanguage';
import { acceptInviteLink } from '../../features/boards/api/invite-links';
import { refreshBoardMembership } from '../../features/boards/invitations';
import { useProfile } from '../../features/profile/api/profile-api';
import { ApiError } from '../../shared/api/http';
import { getSession, useSession } from '../../shared/api/session';
import { tr, type Language } from '../../shared/config/locale';
import { authHref, invitationToken, navigate } from '../../shared/hooks/usePathname';
import { useTheme } from '../../shared/hooks/useTheme';
import { cn } from '../../shared/lib/cn';
import { glassPanelClass } from '../../shared/ui/glass';
import { Button } from '../../shared/ui/primitives/Button';
import { AppLoading } from '../layouts/AppLoading';

type Step =
  'ready' | 'joining' | 'joined' | 'invalid' | 'expired' | 'denied' | 'failed' | 'unconfirmed';

function failure(error: unknown): Step {
  if (error instanceof ApiError) {
    if (error.kind === 'invalid-response') return 'unconfirmed';
    if (error.status === 404) return 'invalid';
    if (error.status === 410) return 'expired';
    if (error.status === 403) return 'denied';
  }
  return 'failed';
}

function InvitationActions({ path, language }: { path: string; language: Language }) {
  const session = useSession();
  const client = useQueryClient();
  const profile = useProfile().data;
  const account =
    profile?.display_name.trim() || profile?.user_display_name.trim() || session.accountId;
  const [step, setStep] = useState<Step>(invitationToken(path) ? 'ready' : 'invalid');
  const request = useRef<AbortController | null>(null);
  const redirect = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      request.current?.abort();
      window.clearTimeout(redirect.current);
    },
    [],
  );
  const t = (en: string, fa: string) => tr(language, en, fa);
  const messages = {
    invalid: t(
      'This link is invalid or has already been used.',
      'این لینک نامعتبر است یا قبلاً استفاده شده است.',
    ),
    expired: t(
      'This link has expired. Ask for a new invitation.',
      'این لینک منقضی شده است. لینک جدیدی درخواست کنید.',
    ),
    denied: t(
      'You do not have permission to join this board.',
      'اجازه پیوستن به این برد را ندارید.',
    ),
    failed: t(
      'Could not join the board. Please try again.',
      'پیوستن به برد ممکن نبود. دوباره تلاش کنید.',
    ),
    unconfirmed: t(
      'Invalid server response. Check your boards before trying again.',
      'پاسخ سرور نامعتبر است. پیش از تلاش دوباره، بردهایتان را بررسی کنید.',
    ),
    joined: t('You joined the board. Opening it now…', 'به برد پیوستید. در حال باز کردن برد…'),
  };

  async function join() {
    if (request.current || session.status !== 'authenticated') return;
    const controller = new AbortController();
    request.current = controller;
    setStep('joining');
    try {
      const id = await acceptInviteLink(path, controller.signal);
      if (controller.signal.aborted || getSession().revision !== session.revision) return;
      setStep('joined');
      // Invalidation marks cached data stale immediately. Keep confirmation visible during navigation.
      void refreshBoardMembership(client, session.revision, id);
      redirect.current = window.setTimeout(() => {
        if (getSession().revision === session.revision)
          navigate(`/boards/${id}`, { replace: true });
      }, 900);
    } catch (error) {
      if (!controller.signal.aborted) setStep(failure(error));
    } finally {
      request.current = null;
    }
  }
  const signedIn = session.status === 'authenticated';
  const busy = step === 'joining' || step === 'joined';
  const actionable =
    step === 'ready' || step === 'joining' || step === 'failed' || step === 'unconfirmed';
  return (
    <>
      {actionable && (
        <p className="text-text-muted">
          {t(
            'You’re invited to join a KarBoard board as an observer.',
            'از شما دعوت شده است تا به‌عنوان ناظر به یک برد کاربورد بپیوندید.',
          )}
        </p>
      )}
      {step !== 'ready' && step !== 'joining' && (
        <p role={step === 'joined' ? 'status' : 'alert'}>{messages[step]}</p>
      )}
      {actionable &&
        (signedIn ? (
          <>
            {account && (
              <p className="text-sm text-text-muted">
                {t('Signed in as', 'حساب فعال')}{' '}
                <bdi className="font-semibold text-text wrap-anywhere">{account}</bdi>
              </p>
            )}
            <Button className="w-full" size="lg" loading={busy} onClick={() => void join()}>
              {busy ? t('Joining…', 'در حال پیوستن…') : t('Join board', 'پیوستن به برد')}
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm text-text-muted">
              {session.status === 'expired'
                ? t('Your session expired. Log in again.', 'نشست شما منقضی شد. دوباره وارد شوید.')
                : t(
                    'Log in or create an account to continue.',
                    'برای ادامه وارد شوید یا حساب بسازید.',
                  )}
            </p>
            <Button className="w-full" size="lg" onClick={() => navigate(authHref('/login', path))}>
              {t('Log in', 'ورود')}
            </Button>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => navigate(authHref('/signup', path))}
            >
              {t('Create an account', 'ساخت حساب')}
            </Button>
          </>
        ))}
      {step !== 'joined' && (
        <Button
          className="w-full"
          variant="ghost"
          disabled={busy}
          onClick={() => navigate(signedIn ? '/home' : '/login', { replace: true })}
        >
          {t('Cancel', 'انصراف')}
        </Button>
      )}
    </>
  );
}

export function InvitationPage({ path }: { path: string }) {
  const session = useSession();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage } = useAuthLanguage();
  if (session.status === 'restoring' || session.status === 'signing-out') return <AppLoading />;
  return (
    <main
      className="relative isolate grid min-h-dvh place-items-center px-4 pt-20 pb-12 text-text"
      lang={language}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
    >
      <LoginWaveBackground key={theme} {...(theme === 'dark' ? { imageSrc: authDarkWaves } : {})} />
      <div className="absolute end-4 top-4 z-20 flex items-center gap-2">
        <AuthLanguageToggle language={language} onToggle={toggleLanguage} />
        <AuthThemeToggle theme={theme} onToggle={toggleTheme} language={language} />
      </div>
      <section
        className={cn(
          glassPanelClass,
          'login-auth-panel relative z-10 w-full min-w-0 max-w-md space-y-4 rounded-glass p-5 text-center shadow-lg sm:p-8',
        )}
      >
        <KarBoardLogo language={language} className="justify-center" />
        <h1 className="text-2xl font-bold">{tr(language, 'Board invitation', 'دعوت به برد')}</h1>
        <InvitationActions key={session.revision} path={path} language={language} />
      </section>
    </main>
  );
}
