import type { Theme } from '../../config/theme';

export const headerVariants = ['minimal', 'layered', 'glass', 'compact', 'context'] as const;
export type HeaderVariant = (typeof headerVariants)[number];
export type HeaderLanguage = 'en' | 'fa';

export type AccountIdentity = { name: string; avatarSrc?: string | undefined };

export type HeaderProps = {
  variant?: HeaderVariant;
  surface?: 'solid' | 'glass';
  theme?: Theme;
  onThemeToggle?: () => void;
  language?: HeaderLanguage;
  onLanguageToggle?: () => void;
  user?: AccountIdentity;
  onLogout?: () => void;
  showNotifications?: boolean;
  onSearch?: (query: string) => void;
  className?: string;
};
