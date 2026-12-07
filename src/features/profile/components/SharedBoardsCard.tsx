import { glassPanelClass } from '../../../shared/ui/glass';
import { EntityAccentIcon } from '../../../shared/ui/entity-icons/EntityAccentIcon';
import { AppLink } from '../../../shared/ui/navigation/AppLink';
import { Badge } from '../../../shared/ui/primitives/Badge';
import type { SharedBoard } from '../types/profile';
import { useProfileLanguage, useProfileText } from './profile-language';

type SharedBoardsCardProps = {
  boards: SharedBoard[];
  emptyMessage?: string;
};

export function SharedBoardsCard({ boards, emptyMessage }: SharedBoardsCardProps) {
  const t = useProfileText();
  const language = useProfileLanguage();
  return (
    <div
      className={`${glassPanelClass} divide-y divide-glass-border overflow-hidden rounded-glass`}
    >
      {boards.length ? (
        boards.map((board) => (
          <AppLink
            key={board.id}
            href={`/boards/${board.id}`}
            className="flex min-h-[50px] items-center gap-3 px-4 py-2 hover:bg-glass-strong focus-visible:outline-none focus-visible:shadow-focus sm:px-5"
          >
            <EntityAccentIcon iconId={board.iconId} />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text">
              {board.name}
            </span>
            <Badge tone="primary" className="shrink-0">
              {t('Sprint')}{' '}
              {language === 'fa'
                ? new Intl.NumberFormat('fa-IR').format(board.sprintNumber)
                : board.sprintNumber}
            </Badge>
          </AppLink>
        ))
      ) : (
        <p className="px-4 py-4 text-sm text-text-muted sm:px-5">
          {emptyMessage ?? t('No shared boards yet.')}
        </p>
      )}
    </div>
  );
}
