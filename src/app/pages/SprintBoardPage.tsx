import { navigate } from '../../shared/hooks/usePathname';
import { LoadingStatus } from '../../shared/ui/feedback/LoadingStatus';
import { boardCapabilities, isBoardAdmin } from '../../features/boards/lib/board-capabilities';
import { DeleteBoardListModal } from '../../features/boards/components/DeleteBoardListModal';
import { BoardHeaderMembers } from '../../features/boards/components/BoardHeaderMembers';
import { rosterAvatarColors } from '../../features/profile/profile';
import { BoardSettingsMenu } from '../../features/boards/components/settings/BoardSettingsMenu';
import { ApiBoardOverview } from '../../features/boards/components/ApiBoardOverview';
import {
  coverImageIdToPresetId,
  presetIdToCoverImageId,
  readBoardTheme,
  resolveBoardBackgroundStyle,
  saveBoardTheme,
  type BoardThemeValue,
} from '../../features/boards/lib/board-theme';
import { boardApi } from '../../features/boards/api/board-api';
import type { BoardDto } from '../../features/boards/api/board-schemas';
import { useBoardBackgroundImage } from '../../features/boards/hooks/useBoardBackgroundImage';
import { boardKeys } from '../../features/boards/hooks/useBoardQueries';
import { useQueryClient } from '@tanstack/react-query';
import { getSessionSnapshot, useSession } from '../../shared/api/session';
import { parseEntityId } from '../../shared/hooks/usePathname';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '../../shared/ui/feedback/toast-context';
import { Button } from '../../shared/ui/primitives/Button';
import { Modal } from '../../shared/ui/overlays/Modal';
import type { SprintTask, TaskInput, TaskAssignmentRoster } from '../../features/tasks/public-api';
import type { useSprintBoard } from '../../features/boards/hooks/useSprintBoard';
import { useBoardFocus } from '../../features/boards/hooks/useBoardFocus';
import { useSprintOverview } from '../../features/boards/hooks/useSprintOverview';
import { useBoardMedia } from '../../features/boards/hooks/useBoardMedia';
import {
  selectBoardTasks,
  type BoardFilterState,
} from '../../features/boards/hooks/useBoardFilters';
import { BoardDragProvider } from '../../features/boards/components/BoardDragProvider';
import { BoardColumns } from '../../features/boards/components/BoardColumns';
import { ListNameModal } from '../../features/boards/components/ListNameModal';
import {
  SprintWorkspaceLayout,
  type SprintWorkspaceChrome,
} from '../layouts/SprintWorkspaceLayout';
import { SprintBoardHeader } from '../../features/boards/components/SprintBoardHeader';
import { SprintOverviewFold } from '../../features/boards/components/SprintOverviewFold';
import { SprintSummary } from '../../features/boards/components/SprintSummary';
import { boardCopy } from '../../features/boards/lib/board-copy';
import { tr } from '../../shared/config/locale';
import type { BoardColumn, SprintBoardController } from '../../features/boards/types/board-types';
import '../styles/sprint-board-interactions.css';

const CreateTaskModal = lazy(() =>
  import('../../features/tasks/components/CreateTaskModal').then((m) => ({
    default: m.CreateTaskModal,
  })),
);

const TaskDetailsPanel = lazy(() =>
  import('../../features/tasks/components/TaskDetailsPanel').then((m) => ({
    default: m.TaskDetailsPanel,
  })),
);
const ApiTaskDetailsPanel = lazy(() =>
  import('../../features/tasks/components/ApiTaskDetailsPanel').then((m) => ({
    default: m.ApiTaskDetailsPanel,
  })),
);
const CsvCardImportModal = lazy(() =>
  import('../../features/tasks/components/CsvCardImportModal').then((m) => ({
    default: m.CsvCardImportModal,
  })),
);

export function SprintBoardView({
  board,
  chrome,
  filters,
  mode,
  api,
  sprintNumber,
}: {
  board: SprintBoardController;
  chrome: SprintWorkspaceChrome;
  filters: BoardFilterState;
  mode: 'api' | 'demo';
  api?: ReturnType<typeof useSprintBoard>;
  sprintNumber?: number | undefined;
}) {
  const { locale } = chrome;
  const toast = useToast();
  const queryClient = useQueryClient();
  const session = useSession();
  const accountId = parseEntityId(session.accountId ?? undefined);
  const boardId = board.data.boardId;
  const apiMode = mode === 'api';
  const serverBackgroundUrl = apiMode ? (api?.backgroundImageUrl ?? null) : null;
  const serverBackground = useBoardBackgroundImage(boardId, serverBackgroundUrl);
  const [demoTheme, setDemoTheme] = useState<BoardThemeValue>(() => readBoardTheme(boardId));
  const serverPreset = coverImageIdToPresetId(api?.coverImageId);
  const displayBoardTheme: BoardThemeValue = apiMode
    ? {
        preset: serverPreset,
        ...(serverBackground.imageUrl ? { customImage: serverBackground.imageUrl } : {}),
      }
    : demoTheme;

  const canManageBackground =
    !apiMode ||
    (!board.data.isArchived && isBoardAdmin(accountId, api?.ownerId, api?.members.data));

  const handleBoardThemeChange = async (value: BoardThemeValue) => {
    if (apiMode) {
      if (!canManageBackground) return false;
      const coverId = presetIdToCoverImageId(value.preset);
      const scope = getSessionSnapshot();
      const detailKey = boardKeys.detail(scope, boardId);
      const metadataKey = [...detailKey, 'metadata'] as const;
      const updated = await boardApi.updateCoverImage(boardId, coverId);
      if (getSessionSnapshot() !== scope) return true;
      const applyCover = (current: BoardDto | undefined) => {
        if (updated && current) {
          return { ...current, ...updated, cover_image_id: coverId, background_image_url: '' };
        }
        if (updated) return { ...updated, cover_image_id: coverId, background_image_url: '' };
        if (!current) return current;
        return { ...current, cover_image_id: coverId, background_image_url: '' };
      };
      queryClient.setQueryData<BoardDto>(metadataKey, applyCover);
      queryClient.removeQueries({ queryKey: [...detailKey, 'background-blob'] });
      await queryClient.invalidateQueries({ queryKey: metadataKey });
      queryClient.setQueryData<BoardDto>(metadataKey, (current) =>
        current ? { ...current, cover_image_id: coverId, background_image_url: '' } : current,
      );
      return true;
    }
    const saved = saveBoardTheme(boardId, value);
    if (saved) setDemoTheme(value);
    return saved;
  };

  const handleUploadBackground = async (file: File) => {
    if (!canManageBackground) {
      throw new Error('Only the board owner or an admin can change the background.');
    }
    const scope = getSessionSnapshot();
    const updated = await boardApi.uploadBackground(boardId, file);
    if (getSessionSnapshot() !== scope) return;
    const backgroundImageUrl =
      updated.background_image_url?.trim() || `/api/boards/${boardId}/background/`;
    const normalized: BoardDto = { ...updated, background_image_url: backgroundImageUrl };
    const detailKey = boardKeys.detail(scope, boardId);
    const metadataKey = [...detailKey, 'metadata'] as const;
    queryClient.setQueryData(metadataKey, normalized);
    queryClient.setQueryData([...detailKey, 'background-blob', backgroundImageUrl], file);
    await queryClient.invalidateQueries({ queryKey: metadataKey });
    // Keep a usable URL if the detail refetch still omits the uploaded background.
    queryClient.setQueryData(metadataKey, (previous: BoardDto | undefined) => {
      if (!previous) return normalized;
      return {
        ...previous,
        background_image_url: previous.background_image_url?.trim() || backgroundImageUrl,
      };
    });
    queryClient.setQueryData([...detailKey, 'background-blob', backgroundImageUrl], file);
  };

  const handleRemoveBackground = async () => {
    if (!canManageBackground) {
      throw new Error('Only the board owner or an admin can change the background.');
    }
    const scope = getSessionSnapshot();
    await boardApi.deleteBackground(boardId);
    if (getSessionSnapshot() !== scope) return;
    const detailKey = boardKeys.detail(scope, boardId);
    queryClient.setQueryData([...detailKey, 'metadata'], (previous: BoardDto | undefined) =>
      previous ? { ...previous, background_image_url: '' } : previous,
    );
    queryClient.removeQueries({ queryKey: [...detailKey, 'background-blob'] });
    await queryClient.invalidateQueries({ queryKey: [...detailKey, 'metadata'] });
    queryClient.setQueryData([...detailKey, 'metadata'], (previous: BoardDto | undefined) =>
      previous ? { ...previous, background_image_url: '' } : previous,
    );
  };

  const boardBackgroundStyle = resolveBoardBackgroundStyle(displayBoardTheme);
  const rosterMembers = api?.members.data;
  const assignmentRoster: TaskAssignmentRoster | undefined = api
    ? {
        members: (rosterMembers ?? []).map((member) => ({
          id: String(member.member_id),
          name: member.display_name,
          role: member.role_display,
          ...(member.avatar ? { src: member.avatar } : {}),
          ...rosterAvatarColors(member),
        })),
        status: api.members.isError
          ? 'error'
          : api.members.isPending && !rosterMembers
            ? 'loading'
            : 'ready',
        onRetry: () => {
          void api.members.refetch();
        },
      }
    : undefined;
  const DetailsPanel = apiMode ? ApiTaskDetailsPanel : TaskDetailsPanel;
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [deleteTask, setDeleteTask] = useState<SprintTask | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const capabilities = api?.capabilities ?? boardCapabilities(mode);
  const [showStats, setShowStats] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('task'),
  );
  // Once mounted, the panel owns drafts across close and reopen.
  const [detailsRequested, setDetailsRequested] = useState(selectedId !== null);
  const [createTarget, setCreateTarget] = useState<string | null>(null);
  const [chooseColumn, setChooseColumn] = useState(false);
  const [csvImport, setCsvImport] = useState<'unused' | 'open' | 'closed'>('unused');
  const [template, setTemplate] = useState<TaskInput | undefined>();
  const [listDialog, setListDialog] = useState<'new' | BoardColumn | null>(null);
  const [activeColumn, setActiveColumn] = useState(
    board.columns.find((column) => column.listType === 'in_progress')?.id ??
      board.columns[0]?.id ??
      '',
  );
  const [deleteTarget, setDeleteTarget] = useState<BoardColumn | null>(null);
  const { query, setQuery, priority, myWork, setMyWork, clearFilters, manualOrder } = filters;
  const tasks = selectBoardTasks(board.data.tasks, board.data.people, locale, filters, apiMode);
  const hasTaskResults = !api?.assignedCards || api.assignedCards.isSuccess;
  const mobile = useBoardMedia('(max-width: 767px)');
  const search = filters.request.search;
  const [searchSelection, setSearchSelection] = useState<{
    search: string;
    handled: boolean;
    reveal?: { columnId: string; query: string } | undefined;
  }>({ search, handled: false });
  const [searchOpen, setSearchOpen] = useState(false);
  const {
    searchRef,
    statusRef,
    summaryRef,
    registerTaskOpener,
    getTaskOpener,
    focusTask,
    focusSearch,
  } = useBoardFocus();
  const draggingRef = useRef(false);
  const {
    contentRef,
    collapsed: overviewCollapsed,
    expand: expandOverview,
  } = useSprintOverview(draggingRef);
  const copy = boardCopy[locale];
  const selectedTask = board.data.tasks.find((task) => task.id === selectedId) ?? null;
  const visibleColumnId = board.columns.some((column) => column.id === activeColumn)
    ? activeColumn
    : (board.columns[0]?.id ?? '');

  if (search !== searchSelection.search) {
    setSearchSelection({ search, handled: false });
  } else if (
    mobile &&
    search &&
    !searchSelection.handled &&
    (api?.searchResultsReady ?? !apiMode)
  ) {
    const matchingColumns = new Set(tasks.map((task) => task.columnId));
    const firstMatch = matchingColumns.has(visibleColumnId)
      ? undefined
      : board.columns.find((column) => matchingColumns.has(column.id));
    // Apply each settled search once so later tab choices and refetches stay independent.
    setSearchSelection({
      search,
      handled: true,
      reveal: firstMatch && { columnId: firstMatch.id, query: search },
    });
    if (firstMatch) setActiveColumn(firstMatch.id);
  }

  const columnOptions = board.columns.map((column) => ({
    id: column.id,
    name: locale === 'fa' ? column.persian : column.name,
  }));

  useEffect(() => {
    function searchShortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || document.querySelector('dialog[open]') || draggingRef.current)
        return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        focusSearch();
      }
    }
    document.addEventListener('keydown', searchShortcut);
    return () => document.removeEventListener('keydown', searchShortcut);
  }, [focusSearch]);
  const getCardReturnFocus = useCallback(
    () => (selectedId ? getTaskOpener(selectedId) : undefined),
    [getTaskOpener, selectedId],
  );
  function openCreate(columnId = board.columns[0]?.id ?? '', chooseColumn = false) {
    if (!capabilities.taskWrites) return;
    setEditingTask(null);
    setTemplate(undefined);
    setChooseColumn(chooseColumn);
    setCreateTarget(columnId);
  }
  function changeSelection(id: string | null) {
    setSelectedId(id);
    if (!apiMode) return;
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('task', id);
    else url.searchParams.delete('task');
    navigate(url.pathname + url.search + url.hash, { replace: true });
  }
  function selectTask(task: SprintTask) {
    setDetailsRequested(true);
    changeSelection(task.id);
  }
  async function setCardArchived(id: string, archived: boolean) {
    if (!board.archiveTask) {
      throw new Error(tr(locale, 'Archive is not available.', 'بایگانی در دسترس نیست.'));
    }
    await board.archiveTask(id, archived);
    if (archived && selectedId === id) changeSelection(null);
  }
  function archiveCard(task: SprintTask) {
    void setCardArchived(task.id, true)
      .then(() => {
        toast.push({
          title: tr(locale, 'Card archived', 'کارت بایگانی شد'),
          tone: 'success',
        });
      })
      .catch((error: unknown) => {
        toast.push({
          title:
            error instanceof Error && error.message.trim()
              ? error.message
              : tr(locale, 'Could not archive the card.', 'بایگانی کارت ممکن نبود.'),
          tone: 'error',
        });
      });
  }
  const canCreate = capabilities.taskWrites && !api?.pending;
  const overlays = (
    <>
      {detailsRequested && (
        <Suspense fallback={<LoadingStatus language={locale} />}>
          <DetailsPanel
            boardId={board.data.boardId}
            capabilities={capabilities}
            assignmentRoster={assignmentRoster}
            onComplete={board.completeTask}
            {...(board.archiveTask && capabilities.taskWrites ? { onArchive: archiveCard } : {})}
            onChecklist={async (id, action) => {
              if (board.editChecklist) await board.editChecklist(id, action);
            }}
            onEditComment={async (id, commentId, content) => {
              if (board.editComment) await board.editComment(id, commentId, content);
            }}
            onDeleteComment={async (id, commentId) => {
              if (board.deleteComment) await board.deleteComment(id, commentId);
            }}
            {...(apiMode
              ? {
                  onEdit: (task: SprintTask) => {
                    setEditingTask(task.id);
                    setTemplate(task);
                    setChooseColumn(false);
                    setCreateTarget(task.columnId);
                  },
                  onDelete: (task: SprintTask) => {
                    setDeleteError('');
                    setDeleteTask(task);
                  },
                }
              : {})}
            mutationPending={api?.pending ?? false}
            readOnly={!capabilities.taskWrites}
            sprintNumber={
              selectedTask?.sprintNumber ??
              sprintNumber ??
              board.data.sprintNumber ??
              (apiMode ? undefined : 9)
            }
            task={selectedTask}
            open={Boolean(selectedTask)}
            columns={columnOptions}
            people={board.data.people}
            locale={locale}
            onClose={() => changeSelection(null)}
            getReturnFocus={getCardReturnFocus}
            onUpdate={async (id, changes) => {
              await board.updateTask(id, changes);
              if (changes.columnId) setActiveColumn(changes.columnId);
            }}
            onComment={board.addComment}
            onDuplicate={(task) => {
              setEditingTask(null);
              setTemplate({
                ...task,
                title: `${task.title} (copy)`,
                ...(apiMode ? { assigneeId: '', assigneeIds: [] } : {}),
              });
              setChooseColumn(false);
              setCreateTarget(task.columnId);
            }}
          />
        </Suspense>
      )}
      {createTarget !== null && (
        <Suspense fallback={<LoadingStatus language={locale} />}>
          <CreateTaskModal
            sprintNumber={sprintNumber ?? board.data.sprintNumber ?? (apiMode ? undefined : 9)}
            activeSprint={sprintNumber === undefined || sprintNumber === board.data.sprintNumber}
            disabled={!capabilities.taskWrites}
            editing={Boolean(editingTask)}
            {...(assignmentRoster
              ? { apiOptions: { labels: api?.labels.data ?? [], roster: assignmentRoster } }
              : {})}
            showColumn={chooseColumn}
            open
            presentation="sprint"
            onClose={() => {
              setCreateTarget(null);
              setEditingTask(null);
              setTemplate(undefined);
            }}
            columns={columnOptions}
            initialColumnId={createTarget}
            people={board.data.people}
            {...(template ? { initialTask: template } : {})}
            locale={locale}
            onCreate={async (input) => {
              if (editingTask) {
                const {
                  assigneeId,
                  assigneeIds = assigneeId ? [assigneeId] : [],
                  ...changes
                } = input;
                const originalIds =
                  template?.assigneeIds ?? (template?.assigneeId ? [template.assigneeId] : []);
                const assignmentChanged =
                  originalIds.length !== assigneeIds.length ||
                  assigneeIds.some((id) => !originalIds.includes(id));
                await board.updateTask(
                  editingTask,
                  assignmentChanged ? { ...changes, assigneeIds } : changes,
                );
              } else await board.createTask(input);
              setActiveColumn(input.columnId);
            }}
          />
        </Suspense>
      )}
      <Modal
        open={Boolean(deleteTask)}
        title={locale === 'fa' ? 'حذف وظیفه' : 'Delete task'}
        onClose={() => {
          if (!api?.pending) setDeleteTask(null);
        }}
        footer={
          <>
            <Button disabled={api?.pending} onClick={() => setDeleteTask(null)}>
              {locale === 'fa' ? 'انصراف' : 'Cancel'}
            </Button>
            <Button
              disabled={api?.pending}
              onClick={() => {
                if (deleteTask && board.deleteTask)
                  void board
                    .deleteTask(deleteTask.id)
                    .then(() => {
                      setDeleteTask(null);
                      changeSelection(null);
                    })
                    .catch((error: unknown) =>
                      setDeleteError(error instanceof Error ? error.message : 'Could not delete.'),
                    );
              }}
            >
              {locale === 'fa' ? 'حذف' : 'Delete permanently'}
            </Button>
          </>
        }
      >
        <p>{deleteTask?.title}</p>
        <p>
          {locale === 'fa'
            ? 'این کار قابل بازگشت نیست.'
            : 'This permanently deletes the task, its checklist and comments.'}
        </p>
        {deleteError && <p role="alert">{deleteError}</p>}
      </Modal>
      {listDialog && (
        <ListNameModal
          locale={locale}
          onClose={() => setListDialog(null)}
          rename={listDialog !== 'new'}
          initialName={listDialog === 'new' ? '' : listDialog.name}
          onSave={async (name) => {
            if (listDialog === 'new') setActiveColumn(await board.addColumn(name));
            else await board.renameColumn(listDialog.id, name);
          }}
        />
      )}
      {deleteTarget && (
        <DeleteBoardListModal
          column={deleteTarget}
          locale={locale}
          onDelete={board.deleteColumn}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
  return (
    <SprintWorkspaceLayout
      {...chrome}
      onEscape={() => draggingRef.current}
      searchRef={searchRef}
      boardControls={{
        canCreate,
        searchOpen,
        query,
        useEmbedding: filters.useEmbedding,
        myWork,
        onQuery: setQuery,
        onEmbeddingToggle: () => filters.setUseEmbedding((value) => !value),
        onMyWorkChange: setMyWork,
        onSearchToggle: () => {
          setSearchOpen(!searchOpen);
          if (!searchOpen) focusSearch();
        },
        onCreate: () => openCreate(board.columns[0]?.id ?? '', true),
        ...(apiMode ? { onCreateFromCsv: () => setCsvImport('open') } : {}),
      }}
      boardActions={{
        canCreate,
        onCreate: () => openCreate(visibleColumnId, true),
        ...(!apiMode && {
          demo: {
            onSprints: () => {
              setSelectedId(null);
              expandOverview();
            },
            onBoard: () => {
              setSelectedId(null);
              statusRef.current?.scrollIntoView({ block: 'start' });
            },
            onProgress: () => {
              setShowStats(true);
              if (overviewCollapsed) expandOverview();
              else summaryRef.current?.scrollIntoView({ block: 'start' });
            },
          },
        }),
      }}
      overlays={overlays}
    >
      {apiMode && csvImport !== 'unused' && (
        <Suspense fallback={<LoadingStatus language={locale} />}>
          <CsvCardImportModal
            open={csvImport === 'open'}
            onClose={() => setCsvImport('closed')}
            locale={locale}
            columns={board.columns.flatMap((column) => [
              { id: column.id, name: column.name },
              { id: column.id, name: column.persian },
            ])}
            members={(api?.members.data ?? []).map((member) => ({
              id: String(member.member_id),
              name: member.display_name,
            }))}
            labels={(api?.labels.data ?? []).map((label) => ({
              id: String(label.id),
              name: label.name,
            }))}
            canCreateColumns={capabilities.listWrites}
            onCreateColumn={board.addColumn}
            {...(api ? { onRefreshColumns: api.refreshColumns } : {})}
            onCreate={async (input) => {
              await board.createTask(input);
            }}
          />
        </Suspense>
      )}
      <div
        ref={contentRef}
        className="sprint-board-content"
        data-overview-collapsed={overviewCollapsed}
        data-show-stats={showStats}
        style={boardBackgroundStyle}
      >
        <SprintBoardHeader
          overviewCollapsed={overviewCollapsed}
          locale={locale}
          apiMode={apiMode}
          boardName={board.data.name}
          description={board.data.description}
          workspaceId={apiMode ? board.data.workspaceId : undefined}
          boardCategory={board.data.category}
          backgroundColor={board.data.backgroundColor}
          sprintDurationDays={board.data.sprintDurationDays}
          sprintNumber={sprintNumber ?? board.data.sprintNumber}
          currentSprintNumber={chrome.sprint.currentNumber}
          isArchived={board.data.isArchived}
          timing={api?.status.data}
          options={api?.options.data}
          filters={filters}
          people={apiMode ? [] : board.data.people}
          membership={
            api && (
              <BoardHeaderMembers
                key={board.data.boardId}
                boardId={board.data.boardId}
                roster={api.members}
                canInvite={capabilities.inviteMembers}
                language={locale}
              />
            )
          }
          settings={
            <BoardSettingsMenu
              boardId={board.data.boardId}
              boardName={board.data.name ?? board.data.workspace}
              workspaceId={apiMode ? board.data.workspaceId : undefined}
              ownerId={api?.ownerId}
              isOwner={apiMode && accountId !== null && api?.ownerId === accountId}
              canEditBoard={apiMode && Boolean(api?.manageable)}
              apiMode={apiMode}
              isArchived={Boolean(board.data.isArchived)}
              canInvite={capabilities.inviteMembers}
              currentSprint={sprintNumber ?? board.data.sprintNumber}
              data={board.data}
              columns={board.columns}
              roster={
                api
                  ? api.members
                  : {
                      data: board.data.people.map((person, index) => ({
                        member_id: person.backendId,
                        display_name: person.name,
                        avatar: person.src ?? null,
                        avatar_color: '',
                        avatar_text_color: '',
                        bio: '',
                        skills: '',
                        role: index === 0 ? 'owner' : 'observer',
                        role_display: person.role ?? (index === 0 ? 'Owner' : 'Member'),
                        joined_at: '2024-10-01T00:00:00Z',
                      })),
                      isPending: false,
                      isError: false,
                      refetch: () => {},
                    }
              }
              boardTheme={displayBoardTheme}
              onBoardThemeChange={handleBoardThemeChange}
              {...(apiMode && canManageBackground
                ? {
                    onUploadBackground: handleUploadBackground,
                    onRemoveBackground: handleRemoveBackground,
                  }
                : {})}
              canManageBackground={canManageBackground}
              isPublic={Boolean(api?.isPublic ?? board.data.isPublic)}
              canRestoreCards={capabilities.taskWrites}
              {...(board.archivedTasks ? { archivedCards: board.archivedTasks } : {})}
              {...(board.archiveTask
                ? {
                    onRestoreCard: (id: string) => setCardArchived(id, false),
                  }
                : {})}
              language={locale}
            />
          }
        />
        <button
          type="button"
          className="sprint-stats-toggle"
          aria-expanded={showStats}
          onClick={() => setShowStats(!showStats)}
        >
          {locale === 'fa' ? 'جزئیات اسپرینت' : 'Sprint details'}{' '}
          <span aria-hidden="true">{showStats ? '−' : '+'}</span>
        </button>
        {apiMode && api ? (
          <ApiBoardOverview
            api={api}
            locale={locale}
            summaryRef={summaryRef}
            overviewCollapsed={overviewCollapsed}
          />
        ) : (
          <SprintOverviewFold collapsed={overviewCollapsed} className="sprint-summary-fold">
            <p className="sprint-order-hint" role="status">
              {locale === 'fa'
                ? 'نسخهٔ نمایشی · تغییرات فقط در این نشست هستند.'
                : 'Demo mode · Changes are local to this session.'}
            </p>
            <SprintSummary data={board.data} locale={locale} mobileRef={summaryRef} />
          </SprintOverviewFold>
        )}
        {board.columns.length === 0 && (
          <p role="status">
            {locale === 'fa' ? 'این برد فهرستی ندارد.' : 'This board has no lists.'}
          </p>
        )}
        {(query ||
          priority ||
          myWork ||
          filters.category ||
          filters.label ||
          filters.storyPoint !== null) && (
          <div className="sprint-filter-summary">
            {hasTaskResults ? (
              <span role="status">
                {api?.showingPreviousResults ? (
                  tr(locale, 'Previous results', 'نتایج قبلی')
                ) : (
                  <>
                    {tasks.length} {locale === 'fa' ? 'وظیفه' : 'matching tasks'}
                    {tasks.length === 0 ? ` · ${copy.noMatches}` : ''}
                  </>
                )}
              </span>
            ) : api?.assignedCards?.isPending ? (
              <span role="status">
                {tr(locale, 'Loading your tasks…', 'در حال بارگذاری کارهای شما…')}
              </span>
            ) : null}
            <Button className="ms-auto" size="sm" variant="ghost" onClick={clearFilters}>
              {copy.clear}
            </Button>
          </div>
        )}
        {hasTaskResults && selectedId && !selectedTask && (
          <p role="status">
            {locale === 'fa'
              ? 'وظیفهٔ انتخاب‌شده در نتیجهٔ فعلی وجود ندارد؛ شاید حذف یا فیلتر شده باشد.'
              : 'The selected task is absent from this result; it may be filtered out or removed.'}
          </p>
        )}
        <BoardDragProvider
          onDraggingChange={(dragging) => {
            draggingRef.current = dragging;
          }}
          locale={locale}
          onMoveColumn={board.moveColumn}
          persistent={apiMode}
          canMoveLists={capabilities.listWrites && !api?.pending}
          canMoveTasks={capabilities.taskWrites && !api?.pending}
          onMoveTask={(id, columnId, index) => {
            return Promise.resolve(board.moveTask(id, columnId, index)).then(() =>
              setActiveColumn(columnId),
            );
          }}
        >
          {hasTaskResults && (
            <BoardColumns
              statusRef={statusRef}
              onTaskOpenRef={registerTaskOpener}
              columns={board.columns}
              tasks={tasks}
              people={board.data.people}
              locale={locale}
              selectedId={selectedId}
              activeColumnId={visibleColumnId}
              searchReveal={searchSelection.reveal}
              onActiveColumnChange={setActiveColumn}
              onSelect={selectTask}
              onComplete={capabilities.taskCompletion ? board.completeTask : undefined}
              onCreate={openCreate}
              onAddList={() => setListDialog('new')}
              onRename={setListDialog}
              onReorder={(id, direction) => {
                void Promise.resolve(board.reorderColumn(id, direction)).catch(() => {});
              }}
              apiMode={apiMode}
              canManageLists={capabilities.listWrites}
              canManageTasks={capabilities.taskWrites}
              mutationPending={api?.pending ?? false}
              onDelete={setDeleteTarget}
              {...(board.archiveTask && capabilities.taskWrites
                ? { onArchiveTask: archiveCard }
                : {})}
              {...(board.deleteTask
                ? {
                    onDeleteTask: (task: SprintTask) => {
                      setDeleteError('');
                      setDeleteTask(task);
                    },
                  }
                : {})}
              onMoveTask={(id, columnId, index) => {
                void Promise.resolve(board.moveTask(id, columnId, index))
                  .then(() => {
                    setActiveColumn(columnId);
                    focusTask(id);
                  })
                  .catch(() => {});
              }}
              manualOrder={manualOrder && capabilities.taskWrites}
            />
          )}
        </BoardDragProvider>
      </div>
    </SprintWorkspaceLayout>
  );
}
