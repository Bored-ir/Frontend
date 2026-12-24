import { useEffect, useId, useRef, useState } from 'react';

import type { Language } from '../../../shared/config/locale';
import { KarBoardMark } from '../../../shared/ui/primitives/KarBoardMark';
import { MoonIcon, SunIcon } from '../../../shared/ui/primitives/icons';
import { landingCopy } from '../landing-copy';
import { landingNavItems } from '../landing-sections';
import { LandingButton } from './LandingButton';

function LanguageGlobeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18" />
    </svg>
  );
}

type LandingNavProps = {
  language: Language;
  theme: 'light' | 'dark';
  onLanguage: (language: Language) => void;
  onTheme: () => void;
};

export function LandingNav({ language, theme, onLanguage, onTheme }: LandingNavProps) {
  const copy = landingCopy(language);
  const menuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const nextLanguage = language === 'fa' ? 'en' : 'fa';
  const languageSwitchLabel = language === 'fa' ? copy.switchToEnglish : copy.switchToPersian;
  const themeSwitchLabel = theme === 'dark' ? copy.switchToLight : copy.switchToDark;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="landing-nav">
      <div className="landing-wrap landing-nav-bar">
        <a className="landing-brand" href="#top">
          <KarBoardMark className="size-8" />
          <span>{copy.brandName}</span>
        </a>

        <nav className="landing-nav-links" aria-label={copy.navLabel}>
          {landingNavItems.map((item) => (
            <a key={item.href} href={item.href}>
              {copy[item.key]}
            </a>
          ))}
        </nav>

        <div className="landing-nav-actions">
          <div className="landing-nav-prefs">
            <button
              type="button"
              className="landing-pref-button landing-lang-button"
              aria-label={languageSwitchLabel}
              aria-pressed={language === 'fa'}
              title={languageSwitchLabel}
              onClick={() => onLanguage(nextLanguage)}
            >
              <LanguageGlobeIcon />
            </button>
            <button
              type="button"
              className="landing-pref-button landing-theme-button"
              aria-label={themeSwitchLabel}
              aria-pressed={theme === 'dark'}
              title={themeSwitchLabel}
              onClick={onTheme}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
          <LandingButton href="/login" variant="secondary" className="landing-nav-auth">
            {copy.logIn}
          </LandingButton>
          <LandingButton href="/signup" className="landing-nav-auth">
            {copy.signUp}
          </LandingButton>
          <button
            ref={menuButtonRef}
            type="button"
            className="landing-pref-button landing-menu-button"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((current) => !current)}
          >
            <span className="sr-only">{open ? copy.closeMenu : copy.openMenu}</span>
            <span className="landing-menu-glyph" data-open={open || undefined} />
          </button>
        </div>
      </div>

      {open ? (
        <div id={menuId} className="landing-mobile-menu">
          <nav aria-label={copy.navLabel}>
            {landingNavItems.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {copy[item.key]}
              </a>
            ))}
          </nav>
          <div className="landing-mobile-auth">
            <LandingButton href="/login" variant="secondary">
              {copy.logIn}
            </LandingButton>
            <LandingButton href="/signup">{copy.signUp}</LandingButton>
          </div>
        </div>
      ) : null}
    </header>
  );
}
