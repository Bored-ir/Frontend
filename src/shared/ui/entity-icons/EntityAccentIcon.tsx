import {
  entityIconColorClasses,
  entityIconOptions,
  entityIconRegistry,
} from './entity-icon-registry';
import { MaterialSymbol } from '../primitives/MaterialSymbol';

const entitySymbols: Record<number, string> = {
  1: 'folder',
  2: 'code',
  3: 'database',
  4: 'school',
  5: 'science',
  6: 'lightbulb',
  7: 'calendar_month',
  8: 'view_kanban',
  9: 'smartphone',
  10: 'build',
  11: 'description',
  12: 'space_dashboard',
  13: 'language',
  14: 'insert_chart',
  15: 'group',
  16: 'rocket_launch',
  17: 'favorite',
  18: 'business_center',
  19: 'shield',
  20: 'star',
};

export function EntityAccentIcon({
  iconId,
  size = 'card',
  className = '',
}: {
  iconId: number;
  size?: 'picker' | 'card' | 'row';
  className?: string;
}) {
  const icon =
    entityIconOptions.find((candidate) => candidate.id === iconId) ??
    entityIconRegistry['workspace-folder'];
  const boxSize = size === 'picker' ? 'size-10' : size === 'row' ? 'size-7' : 'size-8';
  const glyphSize = size === 'picker' ? 'size-5' : size === 'row' ? 'size-4' : 'size-[17px]';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg ${boxSize} ${entityIconColorClasses[icon.color]} ${className}`}
    >
      <MaterialSymbol name={entitySymbols[icon.id] ?? 'folder'} className={glyphSize} />
    </span>
  );
}
