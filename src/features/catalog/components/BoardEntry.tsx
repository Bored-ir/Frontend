import { tr, type Language } from '../../../shared/config/locale';
import { cn } from '../../../shared/lib/cn';
import { EntityAccentIcon } from '../../../shared/ui/entity-icons/EntityAccentIcon';
import { glassPanelClass } from '../../../shared/ui/glass';
import { AppLink } from '../../../shared/ui/navigation/AppLink';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { ProgressBar } from '../../../shared/ui/primitives/Progress';
import type { BoardSummary } from '../api/catalog-api';
import type { BoardStatus } from '../api/catalog-schemas';
import { FavoriteButton } from './FavoriteButton';
export function BoardEntry({
  board,
  language,
  view = 'grid',
  status,
}: {
  board: BoardSummary;
  language: Language;
  view?: 'grid' | 'list';
  status?: BoardStatus | undefined;
}) {
  const progress = status?.board_progress;
  return (
    <article
      className={cn(
        'relative flex min-w-0 gap-3 p-3 wrap-anywhere transition-colors hover:bg-glass-strong',
        view === 'list'
          ? 'flex-wrap items-center first:rounded-t-lg last:rounded-b-lg sm:px-4'
          : cn('flex-1 flex-col rounded-lg', glassPanelClass),
      )}
    >
      <div className={cn('flex min-w-0 items-start gap-2.5', view === 'list' && 'flex-1 basis-40')}>
        <EntityAccentIcon iconId={board.iconId ?? 1} size="row" />
        <AppLink
          href={`/boards/${board.id}`}
          className="min-w-0 flex-1 rounded after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:shadow-focus"
        >
          <span className="block break-words text-sm font-semibold">
            <bdi>{board.name}</bdi>
          </span>
          <span className="mt-1 line-clamp-2 text-xs text-text-muted">
            <bdi>{board.description || tr(language, 'No description', 'بدون توضیحات')}</bdi>
          </span>
        </AppLink>
      </div>
      <div
        className={`flex flex-wrap items-center gap-2 text-xs text-text-muted ${view === 'list' ? 'ms-auto' : 'mt-auto'}`}
      >
        {board.accessLabel && (
          <Badge
            tone={board.accessLabel === 'manageable' ? 'primary' : 'neutral'}
            className="text-[11px]"
          >
            {board.accessLabel === 'manageable'
              ? tr(language, 'Manageable', 'قابل مدیریت')
              : tr(language, 'View only', 'فقط مشاهده')}
          </Badge>
        )}
        {board.isArchived === true && <Badge>{tr(language, 'Archived', 'بایگانی‌شده')}</Badge>}
        {board.isArchived === undefined && board.workspaceId !== undefined && (
          <span>{tr(language, 'Archive state unavailable', 'وضعیت بایگانی نامشخص')}</span>
        )}
        {board.peopleCount !== undefined && (
          <span>
            {board.peopleCount} {tr(language, 'people', 'نفر')}
          </span>
        )}
        {board.currentSprint !== undefined && (
          <span>
            {tr(language, 'Sprint', 'اسپرینت')} <bdi>{board.currentSprint}</bdi>
          </span>
        )}
        <span className="relative z-10 ms-auto">
          <FavoriteButton id={board.id} name={board.name} language={language} />
        </span>
      </div>
      {progress && (
        <div className="space-y-2">
          <div className="flex justify-between gap-2 text-xs text-text-muted">
            <span>
              <bdi dir="ltr">
                {progress.completed_cards} / {progress.total_cards}
              </bdi>{' '}
              {tr(language, 'cards completed', 'کارت تکمیل‌شده')}
            </span>
            <span>
              {progress.total_cards
                ? `${Math.round((progress.completed_cards / progress.total_cards) * 100)}%`
                : tr(language, 'No cards', 'بدون کارت')}
            </span>
          </div>
          <ProgressBar
            label={`${board.name}: ${tr(language, 'completion', 'پیشرفت')}`}
            value={
              progress.total_cards ? (progress.completed_cards / progress.total_cards) * 100 : 0
            }
            valueText={
              progress.total_cards
                ? `${progress.completed_cards} / ${progress.total_cards}`
                : tr(language, 'No cards', 'بدون کارت')
            }
          />
        </div>
      )}
    </article>
  );
}
