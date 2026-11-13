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

type Props = {
  locale: BoardLocale;
  canCreate?: boolean;
  onSprints: () => void;
  onBoard: () => void;
  onCreate: () => void;
  onProgress: () => void;
  onNavigation: () => void;
};

export function SprintBoardMobileNavigation({
  locale,
  canCreate = true,
  onSprints,
  onBoard,
  onCreate,
  onProgress,
  onNavigation,
}: Props) {
  const copy = boardCopy[locale];
  return (
    <nav
      className="sprint-bottom-navigation"
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      aria-label={locale === 'fa' ? 'ناوبری همراه' : 'Mobile navigation'}
    >
      <Button variant="ghost" aria-current="page" onClick={onSprints}>
        <SprintIcon />
        <span>{copy.sprints}</span>
      </Button>
      <Button variant="ghost" onClick={onBoard}>
        <BoardIcon />
        <span>{locale === 'fa' ? 'برد' : 'Board'}</span>
      </Button>
      <Button
        disabled={!canCreate}
        className="sprint-mobile-create"
        aria-label={copy.create}
        onClick={onCreate}
      >
        <PlusIcon />
      </Button>
      <Button variant="ghost" onClick={onProgress}>
        <ChartIcon />
        <span>{locale === 'fa' ? 'پیشرفت' : 'Progress'}</span>
      </Button>
      <Button variant="ghost" aria-label={copy.openNavigation} onClick={onNavigation}>
        <SidebarIcon />
        <span>{locale === 'fa' ? 'بیشتر' : 'More'}</span>
      </Button>
    </nav>
  );
}
