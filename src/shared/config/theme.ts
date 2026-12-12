export const themes = ['light', 'dark'] as const;

export type Theme = (typeof themes)[number];

export const profileThemes = ['theme_1', 'theme_2', 'theme_3'] as const;
export type ProfileTheme = (typeof profileThemes)[number];

export function isProfileTheme(value: unknown): value is ProfileTheme {
  return typeof value === 'string' && profileThemes.some((theme) => theme === value);
}

export const themeStorageKey = 'tak-ray-theme';

export function isTheme(value: string | null | undefined): value is Theme {
  return value === 'light' || value === 'dark';
}

export function readInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(themeStorageKey);
  if (isTheme(stored)) return stored;
  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  return media?.matches ? 'dark' : 'light';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function applyProfileTheme(theme: ProfileTheme): void {
  document.documentElement.dataset.profileTheme = theme;
}
