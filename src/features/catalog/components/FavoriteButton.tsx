import { tr, type Language } from '../../../shared/config/locale';
import { Button } from '../../../shared/ui/primitives/Button';
import { useFavorites } from '../../favorites/favorites';
export function StarGlyph({
  filled = false,
  className = 'size-4',
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    >
      <path d="m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1 3-6Z" />
    </svg>
  );
}
export function FavoriteButton({
  id,
  name,
  language,
}: {
  id: number;
  name: string;
  language: Language;
}) {
  const favorites = useFavorites();
  const selected = favorites.ids.includes(id);
  return (
    <Button
      variant="ghost"
      size="icon"
      className={selected ? 'text-warning-foreground' : 'text-text-muted'}
      aria-label={`${selected ? tr(language, 'Unstar', 'حذف ستاره') : tr(language, 'Star', 'ستاره‌دار کردن')}: ${name}`}
      aria-pressed={selected}
      onClick={() => favorites.toggle(id)}
    >
      <StarGlyph filled={selected} />
    </Button>
  );
}
export function FavoritesNotice({ language }: { language: Language }) {
  const favorites = useFavorites();
  return (
    <p className="text-xs text-text-muted">
      {favorites.persistent
        ? tr(language, 'Saved on this device · Not synced', 'ذخیره در این دستگاه · بدون همگام‌سازی')
        : tr(
            language,
            'Saved for this session only · Not synced',
            'ذخیره فقط در این نشست · بدون همگام‌سازی',
          )}
    </p>
  );
}
