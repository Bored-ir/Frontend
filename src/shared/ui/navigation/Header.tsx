import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../config/env';
import { applyTheme, readInitialTheme, themeStorageKey, type Theme } from '../../config/theme';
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
  variant = 'minimal',
  surface,
  theme,
  onThemeToggle,
  language,
  onLanguageToggle,
  user = { name: 'Sarah Chen' },
  onProfile,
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
  const avatarEndpoint = `${getApiBaseUrl() || window.location.origin}/api/accounts/profile/avatar/file/`;
  const avatarFile = useProfileFile(avatarEndpoint);
  const displayUser = {
    ...user,
    ...(avatarFile.fileUrl ? { avatarUrl: avatarFile.fileUrl } : {}),
  };
  useEffect(() => {
    applyTheme(resolvedTheme);
    window.localStorage.setItem(themeStorageKey, resolvedTheme);
  }, [resolvedTheme]);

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
      <HeaderSearch
        language={resolvedLanguage}
        surface={resolvedSurface}
        {...(onSearch ? { onSearch } : {})}
      />
      <HeaderActions
        language={resolvedLanguage}
        theme={resolvedTheme}
        surface={resolvedSurface}
        user={displayUser}
        showNotifications={showNotifications}
        onThemeToggle={toggleTheme}
        onLanguageToggle={toggleLanguage}
        {...(onProfile ? { onProfile } : {})}
        {...(onLogout ? { onLogout } : {})}
      />
    </header>
  );
}
