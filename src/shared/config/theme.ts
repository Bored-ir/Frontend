export const themes = ['light', 'dark'] as const;

export type Theme = (typeof themes)[number];

export const themeStorageKey = 'tak-ray-theme';

export function isTheme(value: string | null | undefined): value is Theme {
  return value === 'light' || value === 'dark';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}
