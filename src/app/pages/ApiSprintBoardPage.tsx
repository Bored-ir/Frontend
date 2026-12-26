import {
  coverImageIdToPresetId,
  type BoardThemeValue,
} from '../../features/boards/lib/board-theme';
import { useBoardBackgroundImage } from '../../features/boards/hooks/useBoardBackgroundImage';
import { sprintPageLabels } from '../../features/boards/lib/board-copy';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BoardInformation } from '../../features/boards/components/BoardInformation';
import type { BoardPosition } from '../../features/boards/hooks/useBoardPosition';
import { useProfileIdentity, useProfileTemplate } from '../../features/profile/profile';
import { logout } from '../../features/auth/auth';
import { getSession } from '../../shared/api/session';
import {
  navigate,
  parseEntityId,
  sprintPages,
  sprintWorkspaceHref,
  type SprintPage,
} from '../../shared/hooks/usePathname';
import { useTheme } from '../../shared/hooks/useTheme';
import { isTheme, type ProfileTheme, type Theme } from '../../shared/config/theme';
import { tr } from '../../shared/config/locale';
import { useToast } from '../../shared/ui/feedback/toast-context';
import { useDashboard } from '../../features/catalog/catalog';
import { ActivityAccessState } from '../../features/activity-logs/ActivityAccessState';
import {
  SprintWorkspaceLayout,
  type SprintWorkspaceChrome,
} from '../layouts/SprintWorkspaceLayout';
import { ProfileDialog } from '../layouts/ProfileDialog';
import { ApiError } from '../../shared/api/http';
import { useApiSession, useSession } from '../../shared/api/session';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { SprintBoardView } from './SprintBoardPage';
import { useSprintBoard } from '../../features/boards/hooks/useSprintBoard';
import {
  useBoard,
  useBoardMembers,
  useBoards,
  useBoardStatus,
  boardStatusOptions,
} from '../../features/boards/hooks/useBoardQueries';
import { useBoardFilters } from '../../features/boards/hooks/useBoardFilters';
import { ApiBoardState } from '../../features/boards/components/ApiBoardState';
import { isBoardAdmin } from '../../features/boards/lib/board-capabilities';
import { sprintCalendar } from '../../features/boards/lib/sprint-timing';
import type { BoardLocale } from '../../features/boards/types/board-types';
import { AppLoading } from '../layouts/AppLoading';
import { CsvToCardPage } from '../../features/csv-to-card/components/CsvToCardPage';
import { useCsvBoardRole } from '../../features/csv-to-card/hooks/useCsvToCardQueries';
import { LoadingStatus } from '../../shared/ui/feedback/LoadingStatus';

const ActivityLogsRoute = lazy(() =>
  import('./ActivityLogsRoute').then((m) => ({ default: m.ActivityLogsRoute })),
);

const ApiRetrospectivePage = lazy(() =>
  import('../../features/retrospectives/components/ApiRetrospectivePage').then((module) => ({
    default: module.ApiRetrospectivePage,
  })),
);
const ApiBurndownPage = lazy(() =>
  import('../../features/burndown/components/ApiBurndownPage').then((module) => ({
    default: module.ApiBurndownPage,
  })),
);

function ApiBoard({
  boardId,
  page,
  location,
  locale,
  onLocale,
}: {
  boardId: number;
  page: SprintPage;
  location: string;
  locale: BoardLocale;
  onLocale: () => void;
}) {
  const [sidebarOpen, onSidebarOpen] = useState(true);
  const [hasRenderedWorkspace, setHasRenderedWorkspace] = useState(false);
  const [lastChrome, setLastChrome] = useState<SprintWorkspaceChrome | null>(null);
  const url = new URL(location, window.location.origin);
  const queryTheme = url.searchParams.get('theme');
  const themePreferences = useProfileTemplate();
  const { theme, setTheme } = useTheme(
    themePreferences.themeMode,
    isTheme(queryTheme) ? queryTheme : undefined,
  );
  const toast = useToast();
  const metadata = useBoard(boardId);
  const client = useQueryClient();
  const { scope } = useApiSession();
  const csvRole = useCsvBoardRole(boardId);
  const board = metadata.data;
  const { imageUrl } = useBoardBackgroundImage(
    boardId,
    metadata.isSuccess ? metadata.data.background_image_url?.trim() || null : null,
  );
  const boardTheme: BoardThemeValue = {
    preset: coverImageIdToPresetId(board?.cover_image_id),
    ...(imageUrl ? { customImage: imageUrl } : {}),
  };
  const dashboard = useDashboard();
  const canViewLogs =
    dashboard.isSuccess &&
    dashboard.data.groups.some((group) =>
      group.boards.some((entry) => entry.id === boardId && entry.accessLabel === 'manageable'),
    );
  const requestedSprint = parseEntityId(url.searchParams.get('sprint') ?? undefined);
  const boardCurrent = parseEntityId(board?.current_sprint_number.toString());
  const status = useBoardStatus(
    boardId,
    requestedSprint ?? boardCurrent ?? undefined,
    Boolean(board && (requestedSprint || boardCurrent)),
  );
  const currentSprint =
    status.data?.calculated_current_sprint_number ??
    (status.isLoading ? lastChrome?.sprint.currentNumber : undefined) ??
    boardCurrent;
  const future = Boolean(
    status.isSuccess && requestedSprint && currentSprint && requestedSprint > currentSprint,
  );
  const sprintNumber = future
    ? (currentSprint ?? undefined)
    : (requestedSprint ?? currentSprint ?? undefined);
  const findingCurrent = requestedSprint === null && status.isLoading;

  useEffect(() => {
    if (findingCurrent || (requestedSprint !== null && !future) || currentSprint === null) return;
    if (window.location.pathname + window.location.search !== location) return;
    const current = new URL(window.location.href);
    if (future || current.searchParams.has('sprint')) current.searchParams.delete('task');
    current.searchParams.set('sprint', String(currentSprint));
    navigate(current.pathname + current.search + current.hash, { replace: true });
  }, [currentSprint, findingCurrent, location, requestedSprint, future]);

  function onSprintChange(number: number) {
    if (!Number.isSafeInteger(number) || number < 1 || (currentSprint && number > currentSprint))
      return;
    const current = new URL(window.location.href);
    if (parseEntityId(current.searchParams.get('sprint') ?? undefined) === number) return;
    current.searchParams.delete('task');
    current.searchParams.set('sprint', String(number));
    navigate(current.pathname + current.search + current.hash);
  }

  const identity = useProfileIdentity(locale);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const logoutBusy = useRef(false);
  const reportedPreferenceError = useRef<Error | null>(null);
  const rememberWorkspace = useCallback((next: SprintWorkspaceChrome) => {
    setLastChrome((current) => {
      if (
        current?.title === next.title &&
        current.locale === next.locale &&
        current.theme === next.theme &&
        current.navigation.activePage === next.navigation.activePage &&
        current.sprint.currentNumber === next.sprint.currentNumber &&
        current.sprint.number === next.sprint.number
      )
        return current;
      return next;
    });
    setHasRenderedWorkspace(true);
  }, []);
  useEffect(() => {
    if (!themePreferences.error) {
      reportedPreferenceError.current = null;
      return;
    }
    if (reportedPreferenceError.current === themePreferences.error) return;
    reportedPreferenceError.current = themePreferences.error;
    toast.push({
      tone: 'error',
      title: tr(locale, 'Unable to load theme preferences', 'بارگیری ترجیح‌های تم ناموفق بود'),
    });
  }, [themePreferences.error, toast, locale]);
  async function signOut() {
    if (logoutBusy.current) return;
    logoutBusy.current = true;
    setLoggingOut(true);
    const returnTo = window.location.pathname + window.location.search;
    const revision = getSession().revision;
    let unconfirmed = false;
    try {
      await logout();
    } catch {
      unconfirmed = true;
    }
    // Logout clears exactly this session. A newer login must not be navigated away.
    if (getSession().status !== 'authenticated' && getSession().revision === revision + 1)
      navigate(
        `/login?returnTo=${encodeURIComponent(returnTo)}${unconfirmed ? '&logout=unconfirmed' : ''}`,
      );
    logoutBusy.current = false;
    setLoggingOut(false);
  }
  async function saveThemePreferences(profileTheme: ProfileTheme, mode: Theme) {
    try {
      await themePreferences.update(profileTheme, mode);
      return true;
    } catch {
      toast.push({
        tone: 'error',
        title: tr(locale, 'Unable to save theme preferences', 'ذخیرهٔ ترجیح‌های تم ناموفق بود'),
      });
      return false;
    }
  }
  function toggleThemePreference() {
    const previous = theme;
    const next = theme === 'light' ? 'dark' : 'light';
    function apply(mode: Theme) {
      setTheme(mode);
      if (!isTheme(queryTheme)) return;
      const current = new URL(window.location.href);
      current.searchParams.set('theme', mode);
      navigate(current.pathname + current.search + current.hash, { replace: true });
    }
    apply(next);
    const target = window.location.href;
    void saveThemePreferences(themePreferences.profileTheme, next).then((saved) => {
      if (!saved) {
        if (window.location.href === target) apply(previous);
        else setTheme(previous);
      }
    });
  }
  function selectProfileTheme(profileTheme: ProfileTheme) {
    void saveThemePreferences(profileTheme, theme);
  }
  const checkingRange = Boolean(
    requestedSprint && (!currentSprint || requestedSprint > currentSprint),
  );
  if (metadata.isPending || findingCurrent || future || (checkingRange && status.isLoading)) {
    if (!lastChrome) return <AppLoading board />;
    const retainedLinks: SprintWorkspaceChrome['navigation']['links'] = {};
    url.searchParams.delete('task');
    const retainedSearch = url.searchParams.toString();
    for (const target of sprintPages) {
      if (lastChrome.navigation.links[target])
        retainedLinks[target] = sprintWorkspaceHref(
          boardId,
          target,
          retainedSearch ? `?${retainedSearch}` : '',
        );
    }
    return (
      <SprintWorkspaceLayout
        {...lastChrome}
        boardTheme={boardTheme}
        sidebarOpen={sidebarOpen}
        sprint={{ ...lastChrome.sprint, number: requestedSprint ?? lastChrome.sprint.number }}
        navigation={{ activePage: page, links: retainedLinks }}
      >
        <p role="status" className="p-6">
          {tr(locale, 'Loading workspace…', 'در حال بارگذاری فضای کاری…')}
        </p>
      </SprintWorkspaceLayout>
    );
  }
  if (
    !board ||
    (checkingRange && status.isError) ||
    (metadata.error instanceof ApiError && [401, 403, 404].includes(metadata.error.status))
  ) {
    return (
      <main>
        <ApiBoardState
          locale={locale}
          error={metadata.error ?? status.error}
          onRetry={() => {
            void (metadata.error ? metadata : status).refetch();
          }}
        />
      </main>
    );
  }

  const returnSearch = new URLSearchParams(url.search);
  returnSearch.delete('task');
  if (sprintNumber !== undefined && requestedSprint === null)
    returnSearch.set('sprint', String(sprintNumber));
  const search = returnSearch.size ? `?${returnSearch}` : '';
  const links: SprintWorkspaceChrome['navigation']['links'] = {};
  for (const target of sprintPages) {
    if (
      (target !== 'logs' || canViewLogs) &&
      (target !== 'csv-to-card' || csvRole.data?.can_manage)
    )
      links[target] = sprintWorkspaceHref(boardId, target, search);
  }
  const chrome: SprintWorkspaceChrome = {
    boardTheme,
    account: {
      ...identity,
      onLogout: () => {
        void signOut();
      },
      loggingOut,
    },
    apiMode: true,
    sidebarOpen,
    onSidebarOpen,
    locale,
    navigation: { activePage: page, links },
    theme,
    profileTheme: themePreferences.profileTheme,
    themeControlsDisabled:
      !themePreferences.isReady ||
      themePreferences.isLoading ||
      themePreferences.isError ||
      themePreferences.isUpdating,
    title: sprintPageLabels[locale][page],
    sprint: {
      boardName: board.name,
      number: sprintNumber,
      currentNumber: currentSprint ?? undefined,
      onChange: onSprintChange,
      async validate(number) {
        const result = await client.fetchQuery(boardStatusOptions(scope, boardId, number));
        const limit = result.calculated_current_sprint_number ?? currentSprint;
        return limit !== null && number <= limit;
      },
    },
    onLocale,
    onProfile: () => setProfileOpen(true),
    onTheme: toggleThemePreference,
    onProfileThemeChange: selectProfileTheme,
  };
  return (
    <>
      {page === 'csv-to-card' ? (
        <>
          <RememberWorkspace chrome={chrome} onReady={rememberWorkspace} />
          <CsvToCardPage boardId={boardId} chrome={chrome} />
        </>
      ) : page === 'board' || page === 'info' ? (
        <KanbanWorkspace
          key={sprintNumber ?? 'none'}
          statusFeedback={
            status.isLoading || status.isError ? (
              <ApiBoardState
                locale={locale}
                loading={status.isLoading}
                error={status.error}
                onRetry={() => {
                  void status.refetch();
                }}
              />
            ) : null
          }
          information={
            page === 'info' ? (
              <BoardInformation
                locale={locale}
                board={board}
                number={sprintNumber}
                current={currentSprint ?? undefined}
                status={status.isSuccess ? status.data : undefined}
                error={status.error}
                retry={() => {
                  void status.refetch();
                }}
              />
            ) : null
          }
          boardId={boardId}
          chrome={chrome}
          sprintNumber={sprintNumber}
          dashboardManageable={canViewLogs}
          keepWorkspaceVisible={hasRenderedWorkspace}
          onWorkspaceReady={() => {
            rememberWorkspace(chrome);
          }}
        />
      ) : (
        <SprintWorkspaceLayout {...chrome}>
          <RememberWorkspace chrome={chrome} onReady={rememberWorkspace} />
          {(page === 'retrospective' || page === 'burndown') && (
            <SprintReports
              key={sprintNumber ?? 'no-sprint'}
              page={page}
              boardId={boardId}
              boardHref={sprintWorkspaceHref(boardId, 'board', search)}
              ownerId={board.owner}
              ownerName={identity.displayName || tr(locale, 'Board owner', 'مالک برد')}
              sprint={sprintNumber}
              calendar={sprintCalendar(
                status.isSuccess && status.data.sprint_number === sprintNumber
                  ? status.data
                  : undefined,
                locale,
              )}
              onSprintChange={onSprintChange}
              theme={theme}
              locale={locale}
            />
          )}
          {page === 'logs' &&
            (canViewLogs ? (
              <Suspense fallback={<LoadingStatus language={locale} />}>
                <ActivityLogsRoute boardId={boardId} boardName={board.name} locale={locale} />
              </Suspense>
            ) : (
              <ActivityAccessState
                locale={locale}
                pending={dashboard.isPending}
                error={dashboard.isError}
                onRetry={() => {
                  void dashboard.refetch();
                }}
              />
            ))}
        </SprintWorkspaceLayout>
      )}
      <ProfileDialog
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        language={locale}
        identity={identity}
      />
    </>
  );
}

function SprintReports({
  page,
  boardId,
  boardHref,
  ownerId,
  ownerName,
  sprint,
  calendar,
  onSprintChange,
  theme,
  locale,
}: {
  page: 'retrospective' | 'burndown';
  boardId: number;
  boardHref: string;
  ownerId: number;
  ownerName: string;
  sprint: number | undefined;
  calendar: ReturnType<typeof sprintCalendar>;
  onSprintChange: (number: number) => void;
  theme: 'light' | 'dark';
  locale: BoardLocale;
}) {
  const session = useSession();
  const accountId = parseEntityId(session.accountId ?? undefined);
  const roster = useBoardMembers(boardId, sprint !== undefined);
  const isAdmin = isBoardAdmin(accountId, ownerId, roster.isSuccess ? roster.data : undefined);
  const people = (roster.data ?? []).map(({ member_id, display_name }) => ({
    id: member_id,
    name: display_name,
  }));
  if (!people.some((member) => member.id === ownerId)) {
    people.unshift({
      id: ownerId,
      name: accountId === ownerId ? ownerName : tr(locale, 'Board owner', 'مالک برد'),
    });
  }
  const refreshPermissions = () => {
    void roster.refetch();
  };
  const scope = { board: boardId, accountId, isAdmin, sprint, calendar, language: locale };
  return (
    <Suspense
      fallback={
        <p className="p-6 text-text" role="status">
          {tr(locale, 'Loading…', 'در حال بارگیری…')}
        </p>
      }
    >
      {page === 'retrospective' ? (
        <ApiRetrospectivePage
          {...scope}
          boardHref={boardHref}
          onSprintChange={onSprintChange}
          people={people}
          rosterError={roster.error}
          retryRoster={refreshPermissions}
          theme={theme}
        />
      ) : (
        <ApiBurndownPage {...scope} refreshPermissions={refreshPermissions} />
      )}
    </Suspense>
  );
}

type KanbanProps = {
  statusFeedback: React.ReactNode;
  boardId: number;
  chrome: SprintWorkspaceChrome;
  sprintNumber: number | undefined;
  dashboardManageable: boolean;
  keepWorkspaceVisible: boolean;
  onWorkspaceReady: () => void;
};

// Account and board key ApiBoard. The sprint key resets filters without retaining task dialogs.
function KanbanWorkspace({
  information,
  ...props
}: KanbanProps & { information: React.ReactNode }) {
  const filters = useBoardFilters();
  const [position, savePosition] = useState<BoardPosition>();
  if (information)
    return (
      <SprintWorkspaceLayout {...props.chrome}>
        <RememberWorkspace chrome={props.chrome} onReady={() => props.onWorkspaceReady()} />
        {information}
      </SprintWorkspaceLayout>
    );
  return <ApiKanban {...props} filters={filters} position={position} savePosition={savePosition} />;
}
function ApiKanban({
  statusFeedback,
  filters,
  position,
  savePosition,
  boardId,
  chrome,
  sprintNumber,
  dashboardManageable,
  keepWorkspaceVisible,
  onWorkspaceReady,
}: KanbanProps & {
  filters: ReturnType<typeof useBoardFilters>;
  position: BoardPosition | undefined;
  savePosition: (next: BoardPosition) => void;
}) {
  const api = useSprintBoard(boardId, filters.request, {
    sprintNumber,
    dashboardManageable,
    myWork: filters.myWork,
  });
  useEffect(() => {
    if (api.controller) onWorkspaceReady();
  }, [api.controller, onWorkspaceReady]);
  if (api.loading && !api.controller && !api.authenticationRequired && !api.error)
    return keepWorkspaceVisible ? (
      <SprintWorkspaceLayout {...chrome}>
        <p role="status" className="p-6">
          {tr(chrome.locale, 'Loading board…', 'در حال بارگذاری برد…')}
        </p>
      </SprintWorkspaceLayout>
    ) : (
      <AppLoading board />
    );
  if (
    api.authenticationRequired ||
    !api.controller ||
    (api.error instanceof ApiError && [403, 404].includes(api.error.status))
  ) {
    return (
      <main>
        <ApiBoardState
          locale={chrome.locale}
          error={api.error}
          authenticationRequired={api.authenticationRequired}
          onRetry={api.retry}
        />
      </main>
    );
  }
  return (
    <SprintBoardView
      statusFeedback={statusFeedback}
      position={position}
      savePosition={savePosition}
      board={api.controller}
      mode="api"
      filters={filters}
      chrome={chrome}
      api={api}
      sprintNumber={sprintNumber}
    />
  );
}

function RememberWorkspace({
  chrome,
  onReady,
}: {
  chrome: SprintWorkspaceChrome;
  onReady: (chrome: SprintWorkspaceChrome) => void;
}) {
  useEffect(() => onReady(chrome), [chrome, onReady]);
  return null;
}

function ChooseBoard({ locale }: { locale: BoardLocale }) {
  const query = useBoards();
  const session = useApiSession();
  return (
    <main className="p-6 text-text" lang={locale} dir={locale === 'fa' ? 'rtl' : 'ltr'}>
      <h1>{locale === 'fa' ? 'انتخاب برد' : 'Choose a board'}</h1>
      <p>
        {locale === 'fa'
          ? 'بردهای متعلق به شما؛ برای برد مشترک از پیوند مستقیم استفاده کنید.'
          : 'Boards you own. Use a direct board link for boards shared with you.'}
      </p>
      {(query.isPending || query.error || session.authenticationRequired) && (
        <ApiBoardState
          locale={locale}
          authenticationRequired={session.authenticationRequired}
          loading={query.isPending && !query.error && !session.authenticationRequired}
          error={query.error}
          onRetry={() => {
            void query.refetch();
          }}
        />
      )}
      <ul>
        {query.data?.map((board) => (
          <li key={board.id}>
            <AppLink
              className="inline-block wrap-break-word py-2 text-primary underline focus-visible:outline"
              href={`/boards/${board.id}${locale === 'fa' ? '?lang=fa' : ''}`}
            >
              {board.name}
            </AppLink>
          </li>
        ))}
      </ul>
      {query.data?.length === 0 && (
        <p>{locale === 'fa' ? 'بردی وجود ندارد.' : 'No owned boards.'}</p>
      )}
      <a className="text-primary underline" href="/sprint-board?mode=demo">
        {locale === 'fa' ? 'باز کردن نسخهٔ نمایشی' : 'Open demo mode'}
      </a>
    </main>
  );
}
export function ApiSprintBoardPage({
  route,
  location,
  locale,
  onLocale,
}: {
  route: { boardId: number; page: SprintPage } | null;
  location: string;
  locale: BoardLocale;
  onLocale: () => void;
}) {
  const session = useApiSession();
  const raw = new URL(location, window.location.origin).searchParams.get('board');
  const boardId = route?.boardId ?? parseEntityId(raw ?? undefined);
  if (boardId === null) return <ChooseBoard locale={locale} />;
  return (
    <ApiBoard
      key={`${session.scope}:${boardId}`}
      boardId={boardId}
      page={route?.page ?? 'board'}
      location={location}
      locale={locale}
      onLocale={onLocale}
    />
  );
}
