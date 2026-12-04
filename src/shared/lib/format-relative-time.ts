export function formatRelativeTime(iso: string, now: Date, locale = 'en-US') {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000));
  const persian = locale.startsWith('fa');
  const formatted = new Intl.NumberFormat(locale).format;
  if (minutes < 60) return persian ? `${formatted(minutes)} دقیقه پیش` : `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return persian ? `${formatted(hours)} ساعت پیش` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-days, 'day');
}
