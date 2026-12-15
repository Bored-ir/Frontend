export const themes = ['light', 'dark'] as const;

export type Theme = (typeof themes)[number];

export const profileThemes = ['theme_1', 'theme_2', 'theme_3'] as const;
export type ProfileTheme = (typeof profileThemes)[number];

export function isProfileTheme(value: unknown): value is ProfileTheme {
  return typeof value === 'string' && profileThemes.some((theme) => theme === value);
}

export const themeStorageKey = 'tak-ray-theme';
const profilePreferenceStoragePrefix = 'tak-ray-profile-preferences:';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readCachedProfilePreferences(accountId: string | null): {
  profileTheme: ProfileTheme;
  themeMode: Theme | null;
} {
  if (typeof window === 'undefined' || !accountId)
    return { profileTheme: 'theme_1', themeMode: null };
  try {
    const value: unknown = JSON.parse(
      window.localStorage.getItem(`${profilePreferenceStoragePrefix}${accountId}`) ?? 'null',
    );
    if (!isRecord(value)) return { profileTheme: 'theme_1', themeMode: null };
    return {
      profileTheme: isProfileTheme(value.theme) ? value.theme : 'theme_1',
      themeMode: isTheme(typeof value.theme_mode === 'string' ? value.theme_mode : null)
        ? value.theme_mode
        : null,
    };
  } catch {
    return { profileTheme: 'theme_1', themeMode: null };
  }
}

export function cacheProfilePreferences(
  accountId: string | null,
  profileTheme: ProfileTheme,
  themeMode: Theme,
): void {
  if (typeof window === 'undefined' || !accountId) return;
  try {
    window.localStorage.setItem(
      `${profilePreferenceStoragePrefix}${accountId}`,
      JSON.stringify({ theme: profileTheme, theme_mode: themeMode }),
    );
  } catch {
    // Cached preferences are an optimization; the authenticated profile remains authoritative.
  }
}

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
