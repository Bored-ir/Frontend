import { cn } from '../../../shared/lib/cn';
import type { Language } from '../../../shared/config/locale';
import { authCopy } from '../lib/auth-copy';
import { MaterialSymbol } from '../../../shared/ui/primitives/MaterialSymbol';

type AuthLanguageToggleProps = {
  language: Language;
  onToggle: () => void;
  className?: string;
};

function LanguageIcon({ className }: { className?: string }) {
  return <MaterialSymbol name="translate" className={className} />;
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
