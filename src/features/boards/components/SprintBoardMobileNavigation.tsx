import { AppLink } from '../../../shared/ui/navigation/AppLink';
import { tr } from '../../../shared/config/locale';
import { Button } from '../../../shared/ui/primitives/Button';
import {
  BoardIcon,
  ChartIcon,
  CommentIcon,
  PlusIcon,
  SidebarIcon,
  SprintIcon,
} from '../../../shared/ui/primitives/icons';
import { boardCopy, sprintPageLabels } from '../lib/board-copy';
import type { BoardLocale } from '../types/board-types';
import type { SprintNavigation } from './SprintBoardNavigation';

export type SprintBoardMobileActions = {
  canCreate: boolean;
  onCreate: () => void;
  demo?: {
    onSprints: () => void;
    onBoard: () => void;
    onProgress: () => void;
  };
};

const pageIcons = { board: BoardIcon, retrospective: CommentIcon, burndown: ChartIcon };

export function SprintBoardMobileNavigation({
  locale,
  boardActions,
  navigation,
  navigationOpen,
  onNavigation,
}: {
  locale: BoardLocale;
  boardActions?: SprintBoardMobileActions | undefined;
  navigation?: SprintNavigation | undefined;
  navigationOpen: boolean;
  onNavigation: () => void;
}) {
  const copy = boardCopy[locale];
  const demo = boardActions?.demo;

  function pageLink(page: keyof typeof pageIcons) {
    const href = navigation?.links[page];
    if (!href) return null;
    const Icon = pageIcons[page];
    const label =
      page === 'burndown' ? tr(locale, 'Burndown', 'فرسایش') : sprintPageLabels[locale][page];
    return (
      <AppLink
        href={href}
        aria-current={navigation.activePage === page ? 'page' : undefined}
        className="rounded-control focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span className="sprint-bottom-navigation-icon">
          <Icon />
        </span>
        <span>{label}</span>
      </AppLink>
    );
  }

  const moreButton = (
    <Button
      variant="ghost"
      aria-label={navigation ? undefined : copy.openNavigation}
      aria-expanded={navigationOpen}
      aria-haspopup="dialog"
      onClick={onNavigation}
    >
      <span className="sprint-bottom-navigation-icon">
        <SidebarIcon />
      </span>
      <span>{locale === 'fa' ? 'بیشتر' : 'More'}</span>
    </Button>
  );

  return (
    <nav
      className="sprint-bottom-navigation"
      data-compact={(!navigation && !boardActions) || undefined}
      data-create={Boolean(boardActions) || undefined}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      aria-label={locale === 'fa' ? 'ناوبری همراه' : 'Mobile navigation'}
    >
      {navigation && moreButton}
      {demo ? (
        <>
          <Button variant="ghost" aria-current="page" onClick={demo.onSprints}>
            <span className="sprint-bottom-navigation-icon">
              <SprintIcon />
            </span>
            <span>{copy.sprints}</span>
          </Button>
          <Button variant="ghost" onClick={demo.onBoard}>
            <span className="sprint-bottom-navigation-icon">
              <BoardIcon />
            </span>
            <span>{locale === 'fa' ? 'برد' : 'Board'}</span>
          </Button>
        </>
      ) : (
        pageLink('board')
      )}
      {boardActions && (
        <Button
          disabled={!boardActions.canCreate}
          className="sprint-mobile-create"
          aria-label={copy.create}
          onClick={boardActions.onCreate}
        >
          <PlusIcon />
        </Button>
      )}
      {demo ? (
        <Button variant="ghost" onClick={demo.onProgress}>
          <span className="sprint-bottom-navigation-icon">
            <ChartIcon />
          </span>
          <span>{locale === 'fa' ? 'پیشرفت' : 'Progress'}</span>
        </Button>
      ) : (
        <>
          {pageLink('retrospective')}
          {pageLink('burndown')}
        </>
      )}
      {!navigation && moreButton}
    </nav>
  );
}
