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

export function formatTimestamp(value: string, language: Language) {
  // API instants include offsets; display in the browser's local timezone, with a full date on demand.
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function dateOnlyFormatter(language: Language) {
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR-u-ca-persian' : 'en', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
}

function utcDateOnly(value: string) {
  return new Date(`${value}T12:00:00Z`);
}

export function formatDateOnly(value: string, language: Language) {
  return dateOnlyFormatter(language).format(utcDateOnly(value));
}

export function formatDateOnlyRange(start: string, end: string, language: Language) {
  return dateOnlyFormatter(language).formatRange(utcDateOnly(start), utcDateOnly(end));
}
