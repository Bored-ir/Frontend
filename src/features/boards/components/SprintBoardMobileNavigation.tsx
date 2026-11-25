import { Button } from '../../../shared/ui/primitives/Button';
import {
  BoardIcon,
  ChartIcon,
  PlusIcon,
  SidebarIcon,
  SprintIcon,
} from '../../../shared/ui/primitives/icons';
import { boardCopy } from '../lib/board-copy';
import type { BoardLocale } from '../types/board-types';

export type SprintBoardMobileActions = {
  canCreate: boolean;
  onSprints: () => void;
  onBoard: () => void;
  onCreate: () => void;
  onProgress: () => void;
};

export function SprintBoardMobileNavigation({
  locale,
  boardActions,
  onNavigation,
}: {
  locale: BoardLocale;
  boardActions?: SprintBoardMobileActions | undefined;
  onNavigation: () => void;
}) {
  const copy = boardCopy[locale];
  return (
    <nav
      className="sprint-bottom-navigation"
      data-compact={!boardActions || undefined}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      aria-label={locale === 'fa' ? 'ناوبری همراه' : 'Mobile navigation'}
    >
      {boardActions && (
        <>
          <Button variant="ghost" aria-current="page" onClick={boardActions.onSprints}>
            <SprintIcon />
            <span>{copy.sprints}</span>
          </Button>
          <Button variant="ghost" onClick={boardActions.onBoard}>
            <BoardIcon />
            <span>{locale === 'fa' ? 'برد' : 'Board'}</span>
          </Button>
          <Button
            disabled={!boardActions.canCreate}
            className="sprint-mobile-create"
            aria-label={copy.create}
            onClick={boardActions.onCreate}
          >
            <PlusIcon />
          </Button>
          <Button variant="ghost" onClick={boardActions.onProgress}>
            <ChartIcon />
            <span>{locale === 'fa' ? 'پیشرفت' : 'Progress'}</span>
          </Button>
        </>
      )}
      <Button variant="ghost" aria-label={copy.openNavigation} onClick={onNavigation}>
        <SidebarIcon />
        <span>{locale === 'fa' ? 'بیشتر' : 'More'}</span>
      </Button>
    </nav>
  );
}
