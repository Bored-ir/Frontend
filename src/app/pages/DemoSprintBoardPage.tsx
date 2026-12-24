import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { LoadingStatus } from '../../shared/ui/feedback/LoadingStatus';
import { useTheme } from '../../shared/hooks/useTheme';
import { isTheme } from '../../shared/config/theme';
import { tr } from '../../shared/config/locale';
import { Avatar } from '../../shared/ui/primitives/Avatar';
import { Modal } from '../../shared/ui/overlays/Modal';
import { boardCopy, sprintPageLabels } from '../../features/boards/lib/board-copy';
import { DemoSprintBoardView } from './DemoSprintBoardView';
import { useDemoSprintBoard } from '../../features/boards/hooks/useDemoSprintBoard';
import { useBoardFilters } from '../../features/boards/hooks/useBoardFilters';
import type { BoardLocale } from '../../features/boards/types/board-types';
const DemoActivityLogs = lazy(() =>
  import('../../features/activity-logs/DemoActivityLogs').then((m) => ({
    default: m.DemoActivityLogs,
  })),
);
const BurndownPage = lazy(() =>
  import('../../features/burndown/components/BurndownPage').then((m) => ({
    default: m.BurndownPage,
  })),
);
const RetrospectivePage = lazy(() =>
  import('../../features/retrospectives/components/RetrospectivePage').then((m) => ({
    default: m.RetrospectivePage,
  })),
);
import {
  DemoSprintWorkspaceLayout,
  type DemoSprintWorkspaceChrome,
} from './DemoSprintWorkspaceLayout';
import { navigate } from '../../shared/hooks/usePathname';
import { demoCatalogHref, demoSprintHref } from './demo-href';

const demoAccount = { name: 'Aria Chen', description: 'Staff Engineer · Sample' };

export function DemoSprintBoardPage({
  location,
  locale,
  onLocale,
}: {
  location: string;
  locale: BoardLocale;
  onLocale: () => void;
}) {
  const board = useDemoSprintBoard();
  const filters = useBoardFilters();
  const [profileOpen, setProfileOpen] = useState(false);
  const [sprintNumber, setSprintNumber] = useState<number | undefined>(9);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const { searchParams } = new URL(location, window.location.origin);
  const queryTheme = searchParams.get('theme');
  const { theme, toggleTheme } = useTheme(isTheme(queryTheme) ? queryTheme : undefined);
  const copy = boardCopy[locale];
  const boardName = board.data.workspace;
  const view = searchParams.get('view');
  const activePage =
    view === 'logs' || view === 'burndown' || view === 'retrospective' ? view : 'board';
  const chrome: DemoSprintWorkspaceChrome = {
    account: {
      ...demoAccount,
      description: tr(locale, demoAccount.description, 'مهندس ارشد · نمونه'),
    },
    apiMode: false,
    locale,
    navigation: {
      activePage,
      links: {
        board: demoSprintHref(location),
        retrospective: demoSprintHref(location, 'retrospective'),
        burndown: demoSprintHref(location, 'burndown'),
        logs: demoSprintHref(location, 'logs'),
      },
      catalogLinks: {
        home: demoCatalogHref('/home', location),
        boards: demoCatalogHref('/boards', location),
      },
      landingHref: '/',
    },
    theme,
    title: activePage === 'board' ? copy.sprint : sprintPageLabels[locale][activePage],
    sprint: {
      boardName,
      number: sprintNumber,
      currentNumber: 9,
      onChange: setSprintNumber,
    },
    brandHref: demoCatalogHref('/home', location),
    onLocale,
    onProfile: () => setProfileOpen(true),
    onTheme: toggleTheme,
  };
  useEffect(() => {
    if (activePage === 'board') return;
    function searchShortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        searchRef.current?.focus();
      }
    }
    document.addEventListener('keydown', searchShortcut);
    return () => document.removeEventListener('keydown', searchShortcut);
  }, [activePage]);
  return (
    <>
      {activePage === 'board' ? (
        <DemoSprintBoardView board={board} mode="demo" filters={filters} chrome={chrome} />
      ) : (
        <DemoSprintWorkspaceLayout
          {...chrome}
          searchRef={searchRef}
          searchControls={{
            query: filters.query,
            searchOpen,
            onQuery: filters.setQuery,
            onSearchToggle: () => {
              setSearchOpen((open) => !open);
              if (!searchOpen) searchRef.current?.focus();
            },
            onSearchSubmit: () => navigate(demoSprintHref(location)),
          }}
        >
          <Suspense fallback={<LoadingStatus language={locale} />}>
            {activePage === 'logs' ? (
              <DemoActivityLogs boardName={boardName} locale={locale} />
            ) : null}
            {activePage === 'burndown' ? (
              <BurndownPage
                configuration={{
                  theme,
                  role: 'admin',
                  pageState: 'normal',
                  language: locale,
                }}
                sprintSelection={{ number: sprintNumber, onChange: setSprintNumber }}
              />
            ) : null}
            {activePage === 'retrospective' ? (
              <RetrospectivePage
                theme={theme}
                role="owner"
                pageState="normal"
                language={locale}
                sprintSelection={{ number: sprintNumber, onChange: setSprintNumber }}
              />
            ) : null}
          </Suspense>
        </DemoSprintWorkspaceLayout>
      )}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={copy.profile}
        description={copy.local}
        size="small"
      >
        <div className="flex items-center gap-3">
          <Avatar name={demoAccount.name} />
          <div>
            <strong>{demoAccount.name}</strong>
            <p className="text-sm text-text-muted">Staff Engineer · Acme Core Engine</p>
          </div>
        </div>
        <p className="text-sm text-text-muted">{copy.localDescription}</p>
      </Modal>
    </>
  );
}
