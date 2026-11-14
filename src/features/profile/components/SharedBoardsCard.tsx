import { glassPanelClass } from '../../../shared/ui/glass';
import { Badge } from '../../../shared/ui/primitives/Badge';
import type { SharedBoard } from '../types/profile';
import { useProfileText } from './profile-language';

type SharedBoardsCardProps = {
  boards: SharedBoard[];
};

export function SharedBoardsCard({ boards }: SharedBoardsCardProps) {
  const t = useProfileText();
  return (
    <div className={`${glassPanelClass} divide-y divide-glass-border rounded-glass px-4 sm:px-5`}>
      {boards.length ? (
        boards.map((board) => (
          <div key={board.id} className="flex min-h-[50px] items-center gap-3 py-2">
            <span
              aria-hidden="true"
              className="size-9 shrink-0 rounded-lg border border-glass-border bg-surface-2"
            />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text">
              {board.name}
            </span>
            <Badge tone="primary" className="shrink-0">
              {t('Sprint')} {board.sprintNumber}
            </Badge>
          </div>
        ))
      ) : (
        <p className="py-4 text-sm text-text-muted">{t('No shared boards yet.')}</p>
      )}
    </div>
  );
}
