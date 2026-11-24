import { ApiError } from '../../shared/api/http';
import { useApiSession } from '../../shared/api/session';
import { AppLink } from '../../shared/ui/navigation/AppLink';
import { SprintBoardView } from './SprintBoardPage';
import { useSprintBoard } from '../../features/boards/hooks/useSprintBoard';
import { useBoards } from '../../features/boards/hooks/useBoardQueries';
import { useBoardFilters } from '../../features/boards/hooks/useBoardFilters';
import { ApiBoardState } from '../../features/boards/components/ApiBoardState';
import type { BoardLocale } from '../../features/boards/types/board-types';
function ApiBoard({
  boardId,
  locale,
  onLocale,
}: {
  boardId: number;
  locale: BoardLocale;
  onLocale: () => void;
}) {
  const filters = useBoardFilters();
  const api = useSprintBoard(boardId, filters.request);
  if (
    api.authenticationRequired ||
    !api.controller ||
    (api.error instanceof ApiError && [403, 404].includes(api.error.status))
  )
    return (
      <main>
        <ApiBoardState
          locale={locale}
          loading={api.loading && !api.authenticationRequired && !api.error}
          error={api.error}
          authenticationRequired={api.authenticationRequired}
          onRetry={api.retry}
        />
      </main>
    );
  return (
    <SprintBoardView
      board={api.controller}
      mode="api"
      filters={filters}
      locale={locale}
      onLocale={onLocale}
      api={api}
    />
  );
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
              className="inline-block break-words py-2 text-primary underline focus-visible:outline"
              href={`/sprint-board?board=${board.id}${locale === 'fa' ? '&lang=fa' : ''}`}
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
  locale,
  onLocale,
}: {
  locale: BoardLocale;
  onLocale: () => void;
}) {
  const session = useApiSession();
  const raw = new URLSearchParams(window.location.search).get('board');
  const boardId = raw && /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(boardId) || boardId <= 0) return <ChooseBoard locale={locale} />;
  return (
    <ApiBoard
      key={`${session.scope}:${boardId}`}
      boardId={boardId}
      locale={locale}
      onLocale={onLocale}
    />
  );
}
