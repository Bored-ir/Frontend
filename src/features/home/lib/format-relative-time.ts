export function formatRelativeTime(iso: string, now: Date, locale = 'en-US') {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1
    ? 'yesterday'
    : new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-days, 'day');
}
