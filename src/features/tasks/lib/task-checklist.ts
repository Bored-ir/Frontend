export function formatChecklistCompletion(locale: 'en' | 'fa', completed: number, total: number) {
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
  }).format(total ? completed / total : 0);
  return locale === 'fa' ? `${percent} تکمیل‌شده` : `${percent} complete`;
}
