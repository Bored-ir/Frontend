export type Language = 'en' | 'fa';
export function readPreferredLanguage(override: string | null): Language {
  return (override ?? localStorage.getItem('tak-ray-language')) === 'fa' ? 'fa' : 'en';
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

export function formatDateOnly(value: string, language: Language) {
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR-u-ca-persian' : 'en', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
}
