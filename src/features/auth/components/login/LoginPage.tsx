import './login-page.css';

import authDarkWaves from '../../../../assets/images/auth-dark-waves.jpg';
import loginMarbleWaves from '../../../../assets/images/login-marble-waves.jpg';
import { cn } from '../../../../shared/lib/cn';
import { navigate, loginDestination, invitationToken } from '../../../../shared/hooks/usePathname';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import { useAuthLanguage } from '../../hooks/useAuthLanguage';
import { AuthLanguageToggle } from '../AuthLanguageToggle';
import { AuthThemeToggle } from '../AuthThemeToggle';
import { LoginForm } from './LoginForm';
import { LoginHero } from './LoginHero';
import { LoginWaveBackground } from './LoginWaveBackground';

export function LoginPage() {
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage } = useAuthLanguage();
  const waveSrc = theme === 'dark' ? authDarkWaves : loginMarbleWaves;

  return (
    <div className="login-toast-scope" lang={language} dir={language === 'fa' ? 'rtl' : 'ltr'}>
      <ToastProvider language={language}>
        <main className="relative z-[1] min-h-dvh min-w-0 overflow-x-clip text-text">
          <LoginWaveBackground key={theme} imageSrc={waveSrc} />
          {new URLSearchParams(window.location.search).get('logout') === 'unconfirmed' && (
            <p role="alert" className="relative z-20 bg-surface p-4 text-sm text-text">
              Signed out on this device. Server logout could not be confirmed.
            </p>
          )}
          <div className="absolute end-4 top-4 z-20 flex items-center gap-2 sm:end-6 sm:top-6">
            <AuthLanguageToggle language={language} onToggle={toggleLanguage} />
            <AuthThemeToggle theme={theme} onToggle={toggleTheme} language={language} />
          </div>
          <div
            className={cn(
              'login-page-shell relative z-10 mx-auto grid w-full min-w-0 max-w-6xl',
              'min-h-dvh content-start items-stretch gap-8 py-6',
              'min-[480px]:py-8',
              'sm:gap-10 sm:py-10',
              'md:gap-12 md:py-12',
              'lg:grid-cols-[minmax(0,1.15fr)_auto] lg:content-center lg:items-start lg:gap-10 lg:py-14',
              'xl:gap-14 xl:py-16',
            )}
          >
            <div className="order-1 flex w-full min-w-0 justify-center lg:order-2 lg:w-auto lg:justify-end">
              <LoginForm
                language={language}
                onSuccess={() => {
                  const destination = loginDestination();
                  navigate(destination, { replace: !!invitationToken(destination) });
                }}
              />
            </div>
            <LoginHero className="order-2 w-full min-w-0 lg:order-1 lg:pt-2" language={language} />
          </div>
        </main>
      </ToastProvider>
    </div>
  );
}
