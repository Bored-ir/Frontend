export const themes = ['light', 'dark'] as const;

export type Theme = (typeof themes)[number];

export const profileThemes = ['theme_1', 'theme_2', 'theme_3'] as const;
export type ServerProfileTheme = (typeof profileThemes)[number];
export type ProfileTheme = ServerProfileTheme | 'trello';

export function isProfileTheme(value: unknown): value is ServerProfileTheme {
  return typeof value === 'string' && profileThemes.some((theme) => theme === value);
}

export const themeStorageKey = 'tak-ray-theme';
const profilePreferenceStoragePrefix = 'tak-ray-profile-preferences:';
const trelloPreferenceStoragePrefix = 'tak-ray-trello-preference:';

export function readTrelloPreference(accountId: string | null): boolean {
  if (!accountId || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${trelloPreferenceStoragePrefix}${accountId}`) === 'true';
  } catch {
    return false;
  }
}

export function storeTrelloPreference(accountId: string, selected: boolean): void {
  try {
    const key = `${trelloPreferenceStoragePrefix}${accountId}`;
    if (selected) window.localStorage.setItem(key, 'true');
    else window.localStorage.removeItem(key);
  } catch {
    // Storage may be unavailable; the current session can still display the selection.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readCachedProfilePreferences(accountId: string | null): {
  profileTheme: ProfileTheme;
  themeMode: Theme | null;
} {
  if (typeof window === 'undefined' || !accountId)
    return { profileTheme: 'theme_1', themeMode: null };
  const fallback = {
    profileTheme: readTrelloPreference(accountId) ? 'trello' : 'theme_1',
    themeMode: null,
  } satisfies { profileTheme: ProfileTheme; themeMode: null };
  try {
    const value: unknown = JSON.parse(
      window.localStorage.getItem(`${profilePreferenceStoragePrefix}${accountId}`) ?? 'null',
    );
    if (!isRecord(value)) return fallback;
    const themeMode = value.theme_mode;
    return {
      profileTheme:
        fallback.profileTheme !== 'trello' && isProfileTheme(value.theme)
          ? value.theme
          : fallback.profileTheme,
      themeMode: isTheme(themeMode) ? themeMode : null,
    };
  } catch {
    return fallback;
  }
}

export function cacheProfilePreferences(
  accountId: string | null,
  profileTheme: ServerProfileTheme,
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

export function isTheme(value: unknown): value is Theme {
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
