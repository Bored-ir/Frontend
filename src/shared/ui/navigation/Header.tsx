import { useEffect, useState } from 'react';
import {
  applyProfileTheme,
  applyTheme,
  readInitialTheme,
  themeStorageKey,
  type Theme,
} from '../../config/theme';
import { cn } from '../../lib/cn';
import { useProfileFile } from '../../../features/profile/profile';
import { HeaderActions } from './HeaderActions';
import { HeaderSearch } from './HeaderSearch';
import type { HeaderLanguage, HeaderProps } from './header-types';
import './header.css';

const languageStorageKey = 'tak-ray-language';

function readInitialLanguage(): HeaderLanguage {
  if (typeof window === 'undefined') return 'en';
  return window.localStorage.getItem(languageStorageKey) === 'fa' ? 'fa' : 'en';
}

export function Header({
  leading,
  searchSlot,
  children,
  onViewProfile,
  variant = 'minimal',
  surface,
  theme,
  onThemeToggle,
  profileTheme = 'theme_1',
  onProfileThemeChange,
  themeControlsDisabled,
  language,
  onLanguageToggle,
  user,
  onLogout,
  onSearch,
  showNotifications = true,
  className,
}: HeaderProps) {
  const [localTheme, setLocalTheme] = useState<Theme>(readInitialTheme);
  const [localLanguage, setLocalLanguage] = useState<HeaderLanguage>(readInitialLanguage);
  const resolvedTheme = theme ?? localTheme;
  const resolvedLanguage = language ?? localLanguage;
  const resolvedSurface = surface ?? (variant === 'glass' ? 'glass' : 'solid');
  const account = user ?? { name: resolvedLanguage === 'fa' ? 'حساب کاربری' : 'Account' };
  const avatarFile = useProfileFile(
    account.avatarSrc?.startsWith('blob:') ? undefined : account.avatarSrc,
  );
  const displayUser = {
    ...account,
    ...(avatarFile.fileUrl ? { avatarSrc: avatarFile.fileUrl } : {}),
  };
  useEffect(() => {
    applyTheme(resolvedTheme);
    window.localStorage.setItem(themeStorageKey, resolvedTheme);
  }, [resolvedTheme]);
  useEffect(() => applyProfileTheme(profileTheme), [profileTheme]);

  useEffect(() => {
    document.documentElement.lang = resolvedLanguage;
    document.documentElement.dir = resolvedLanguage === 'fa' ? 'rtl' : 'ltr';
    window.localStorage.setItem(languageStorageKey, resolvedLanguage);
  }, [resolvedLanguage]);

  function toggleTheme() {
    if (onThemeToggle) onThemeToggle();
    else setLocalTheme((current) => (current === 'light' ? 'dark' : 'light'));
  }

  function toggleLanguage() {
    if (onLanguageToggle) onLanguageToggle();
    else setLocalLanguage((current) => (current === 'en' ? 'fa' : 'en'));
  }

  return (
    <header
      className={cn(
        'app-header',
        `app-header--${variant}`,
        resolvedSurface === 'glass' && 'app-header--glass',
        className,
      )}
      data-variant={variant}
      data-surface={resolvedSurface}
    >
      {leading}
      {searchSlot === undefined ? (
        <HeaderSearch
          language={resolvedLanguage}
          surface={resolvedSurface}
          {...(onSearch ? { onSearch } : {})}
        />
      ) : (
        searchSlot
      )}
      <HeaderActions
        language={resolvedLanguage}
        theme={resolvedTheme}
        surface={resolvedSurface}
        user={displayUser}
        {...(onViewProfile ? { onViewProfile } : {})}
        showNotifications={showNotifications}
        onThemeToggle={toggleTheme}
        profileTheme={profileTheme}
        {...(onProfileThemeChange ? { onProfileThemeChange } : {})}
        {...(themeControlsDisabled !== undefined ? { themeControlsDisabled } : {})}
        onLanguageToggle={toggleLanguage}
        {...(onLogout ? { onLogout } : {})}
      >
        {children}
      </HeaderActions>
    </header>
  );
}
