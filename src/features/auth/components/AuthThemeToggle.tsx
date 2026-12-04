import { cn } from '../../../shared/lib/cn';
import type { Language } from '../../../shared/config/locale';
import type { Theme } from '../../../shared/config/theme';
import { MoonIcon, SunIcon } from '../../../shared/ui/primitives/icons';
import { authCopy } from '../lib/auth-copy';

type AuthThemeToggleProps = {
  theme: Theme;
  onToggle: () => void;
  language?: Language;
  className?: string;
};

/**
 * Light/dark control for auth marketing pages. Uses kit tokens; does not change the UI kit.
 */
export function AuthThemeToggle({
  theme,
  onToggle,
  language = 'en',
  className,
}: AuthThemeToggleProps) {
  const copy = authCopy(language);
  const nextLabel = theme === 'light' ? copy.switchToDark : copy.switchToLight;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={nextLabel}
      aria-pressed={theme === 'dark'}
      title={nextLabel}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-control',
        'border border-glass-border bg-glass-field text-text shadow-sm backdrop-blur-glass',
        'hover:bg-glass-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
        className,
      )}
    >
      {theme === 'light' ? <MoonIcon className="size-5" /> : <SunIcon className="size-5" />}
    </button>
  );
}
