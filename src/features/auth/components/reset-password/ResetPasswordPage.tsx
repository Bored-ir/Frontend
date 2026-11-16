import '../login/login-page.css';

import authDarkWaves from '../../../../assets/images/auth-dark-waves.jpg';
import loginMarbleWaves from '../../../../assets/images/login-marble-waves.jpg';
import { cn } from '../../../../shared/lib/cn';
import { navigate } from '../../../../shared/hooks/usePathname';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { ToastProvider } from '../../../../shared/ui/feedback/Toast';
import { AuthThemeToggle } from '../AuthThemeToggle';
import { LoginWaveBackground } from '../login/LoginWaveBackground';
import { ResetPasswordForm } from './ResetPasswordForm';
import { ResetPasswordHero } from './ResetPasswordHero';

export function ResetPasswordPage() {
  const { theme, toggleTheme } = useTheme();
  const waveSrc = theme === 'dark' ? authDarkWaves : loginMarbleWaves;

  return (
    <div className="login-toast-scope">
      <ToastProvider>
        <main className="relative min-h-dvh overflow-x-hidden text-text">
          <LoginWaveBackground key={theme} imageSrc={waveSrc} />
          <div className="absolute end-4 top-4 z-20 sm:end-6 sm:top-6">
            <AuthThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
          <div
            className={cn(
              'login-page-shell relative z-10 mx-auto grid w-full max-w-6xl',
              'min-h-dvh content-start items-stretch gap-8 py-6',
              'min-[480px]:py-8',
              'sm:gap-10 sm:py-10',
              'md:gap-12 md:py-12',
              'lg:grid-cols-[minmax(0,1.1fr)_auto] lg:content-center lg:items-center lg:gap-10 lg:py-14',
              'xl:gap-14 xl:py-16',
            )}
          >
            <div className="order-1 flex w-full justify-center lg:order-2 lg:w-auto lg:justify-end">
              <ResetPasswordForm onSuccessNavigate={() => navigate('/login')} />
            </div>
            <ResetPasswordHero className="order-2 w-full min-w-0 lg:order-1" />
          </div>
        </main>
      </ToastProvider>
    </div>
  );
}
