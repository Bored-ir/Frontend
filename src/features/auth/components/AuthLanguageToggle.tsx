import { cn } from '../../../shared/lib/cn';
import type { Language } from '../../../shared/config/locale';
import { authCopy } from '../lib/auth-copy';

type AuthLanguageToggleProps = {
  language: Language;
  onToggle: () => void;
  className?: string;
};

function LanguageIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18" />
    </svg>
  );
}

/**
 * English/Persian control for auth marketing pages.
 */
export function AuthLanguageToggle({ language, onToggle, className }: AuthLanguageToggleProps) {
  const copy = authCopy(language);
  const label = language === 'en' ? copy.switchToPersian : copy.switchToEnglish;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={language === 'fa'}
      title={label}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-control',
        'border border-glass-border bg-glass-field text-text shadow-sm backdrop-blur-glass',
        'hover:bg-glass-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
        className,
      )}
    >
      <LanguageIcon className="size-5" />
    </button>
  );
}
