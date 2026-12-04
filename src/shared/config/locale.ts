export type Language = 'en' | 'fa';

export const LANGUAGE_STORAGE_KEY = 'tak-ray-language';

export function readPreferredLanguage(override: string | null = null): Language {
  return (override ?? window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) === 'fa' ? 'fa' : 'en';
}

export function writePreferredLanguage(language: Language): void {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
}

export const tr = (language: Language, english: string, persian: string) =>
  language === 'fa' ? persian : english;
