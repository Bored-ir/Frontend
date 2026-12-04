import type { Theme } from '../../config/theme';

export const headerVariants = ['minimal', 'layered', 'glass', 'compact', 'context'] as const;
export type HeaderVariant = (typeof headerVariants)[number];
export type HeaderLanguage = 'en' | 'fa';

export type HeaderProps = {
  variant?: HeaderVariant;
  surface?: 'solid' | 'glass';
  theme?: Theme;
  onThemeToggle?: () => void;
  language?: HeaderLanguage;
  onLanguageToggle?: () => void;
  user?: { name: string; avatarUrl?: string };
  onProfile?: () => void;
  onLogout?: () => void;
  showNotifications?: boolean;
  onSearch?: (query: string) => void;
  className?: string;
};
