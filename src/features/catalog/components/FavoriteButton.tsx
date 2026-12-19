import { tr, type Language } from '../../../shared/config/locale';
import { Button } from '../../../shared/ui/primitives/Button';
import { useFavorites } from '../../favorites/favorites';
import { MaterialSymbol } from '../../../shared/ui/primitives/MaterialSymbol';
export function StarGlyph({
  filled = false,
  className = 'size-4',
}: {
  filled?: boolean;
  className?: string;
}) {
  return <MaterialSymbol name="star" filled={filled} className={className} />;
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
