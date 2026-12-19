import { lazy, Suspense, useState } from 'react';
import { LoadingStatus } from '../../shared/ui/feedback/LoadingStatus';
import { useTheme } from '../../shared/hooks/useTheme';
import { isTheme } from '../../shared/config/theme';
import { tr } from '../../shared/config/locale';
import { Avatar } from '../../shared/ui/primitives/Avatar';
import { Modal } from '../../shared/ui/overlays/Modal';
import { boardCopy } from '../../features/boards/lib/board-copy';
import { SprintBoardView } from './SprintBoardPage';
import { useDemoSprintBoard } from '../../features/boards/hooks/useDemoSprintBoard';
import { useBoardFilters } from '../../features/boards/hooks/useBoardFilters';
import type { BoardLocale } from '../../features/boards/types/board-types';
import {
  SprintWorkspaceLayout,
  type SprintWorkspaceChrome,
} from '../layouts/SprintWorkspaceLayout';

const DemoActivityLogs = lazy(() =>
  import('../../features/activity-logs/DemoActivityLogs').then((m) => ({
    default: m.DemoActivityLogs,
  })),
);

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
  const { pathname, searchParams } = new URL(location, window.location.origin);
  const queryTheme = searchParams.get('theme');
  const { theme, toggleTheme } = useTheme(isTheme(queryTheme) ? queryTheme : undefined);
  const copy = boardCopy[locale];
  const boardName = board.data.workspace;
  const showLogs = searchParams.get('view') === 'logs';
  searchParams.delete('view');
  const boardHref = `${pathname}?${searchParams}`;
  searchParams.set('view', 'logs');
  const chrome: SprintWorkspaceChrome = {
    account: {
      ...demoAccount,
      description: tr(locale, demoAccount.description, 'مهندس ارشد · نمونه'),
    },
    apiMode: false,
    locale,
    navigation: {
      activePage: showLogs ? 'logs' : 'board',
      links: { board: boardHref, logs: `${pathname}?${searchParams}` },
    },
    theme,
    title: showLogs
      ? tr(locale, 'Activity Logs demo', 'نسخهٔ نمایشی گزارش فعالیت‌ها')
      : copy.sprint,
    sprint: { boardName, number: board.data.sprintNumber },
    onLocale,
    onProfile: () => setProfileOpen(true),
    onTheme: toggleTheme,
  };
  return (
    <>
      {showLogs ? (
        <SprintWorkspaceLayout {...chrome}>
          <Suspense fallback={<LoadingStatus language={locale} />}>
            <DemoActivityLogs boardName={boardName} locale={locale} />
          </Suspense>
        </SprintWorkspaceLayout>
      ) : (
        <SprintBoardView board={board} mode="demo" filters={filters} chrome={chrome} />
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
