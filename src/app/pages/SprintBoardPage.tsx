import { boardCapabilities } from '../../features/boards/lib/board-capabilities';
import { DeleteBoardListModal } from '../../features/boards/components/DeleteBoardListModal';
import { ApiBoardOverview } from '../../features/boards/components/ApiBoardOverview';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../shared/hooks/useTheme';
import { isTheme } from '../../shared/config/theme';
import { Button } from '../../shared/ui/primitives/Button';
import { Avatar } from '../../shared/ui/primitives/Avatar';
import { Modal } from '../../shared/ui/overlays/Modal';
import {
  CreateTaskModal,
  TaskDetailsPanel,
  ApiTaskDetailsPanel,
  type SprintTask,
  type TaskInput,
  type TaskAssignmentRoster,
} from '../../features/tasks/public-api';
import type { useSprintBoard } from '../../features/boards/hooks/useSprintBoard';
import { useBoardFocus } from '../../features/boards/hooks/useBoardFocus';
import {
  selectBoardTasks,
  type BoardFilterState,
} from '../../features/boards/hooks/useBoardFilters';
import { SprintBoardMobileNavigation } from '../../features/boards/components/SprintBoardMobileNavigation';
import { useBoardMedia } from '../../features/boards/hooks/useBoardMedia';
import { BoardDragProvider } from '../../features/boards/components/BoardDragProvider';
import { BoardColumns } from '../../features/boards/components/BoardColumns';
import { ListNameModal } from '../../features/boards/components/ListNameModal';
import { SprintBoardNavigation } from '../../features/boards/components/SprintBoardNavigation';
import {
  SprintBoardHeader,
  SprintBoardTopbar,
} from '../../features/boards/components/SprintBoardHeader';
import { SprintSummary } from '../../features/boards/components/SprintSummary';
import { boardCopy } from '../../features/boards/lib/board-copy';
import type {
  BoardColumn,
  BoardAccount,
  BoardLocale,
  SprintBoardController,
} from '../../features/boards/types/board-types';
import '../styles/sprint-board.css';
import '../styles/sprint-board-navigation.css';
import '../styles/sprint-board-interactions.css';

export function SprintBoardView({
  board,
  account,
  filters,
  mode,
  locale,
  onLocale,
  api,
}: {
  board: SprintBoardController;
  account?: BoardAccount;
  filters: BoardFilterState;
  mode: 'api' | 'demo';
  locale: BoardLocale;
  onLocale: () => void;
  api?: ReturnType<typeof useSprintBoard>;
}) {
  const assignmentRoster: TaskAssignmentRoster | undefined = api
    ? {
        members:
          api.members.data?.map((member) => ({
            id: String(member.member_id),
            name: member.display_name,
            role: member.role_display,
          })) ?? [],
        status: api.members.isError ? 'error' : api.members.isPending ? 'loading' : 'ready',
        onRetry: () => {
          void api.members.refetch();
        },
      }
    : undefined;
  const apiMode = mode === 'api';
  const DetailsPanel = apiMode ? ApiTaskDetailsPanel : TaskDetailsPanel;
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [deleteTask, setDeleteTask] = useState<SprintTask | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const capabilities = api?.capabilities ?? boardCapabilities(mode);
  const queryTheme = new URLSearchParams(window.location.search).get('theme');
  const { theme, toggleTheme } = useTheme(isTheme(queryTheme) ? queryTheme : undefined);
  const [leftOpen, setLeftOpen] = useState(() => !window.matchMedia('(max-width: 767px)').matches);
  const navigationDrawer = useBoardMedia('(max-width: 767px)');
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('task'),
  );
  const [detailsOpen, setDetailsOpen] = useState(Boolean(selectedId));
  const [createTarget, setCreateTarget] = useState<string | null>(null);
  const [template, setTemplate] = useState<TaskInput | undefined>();
  const [createPresentation, setCreatePresentation] = useState<'sprint' | 'dossier'>('sprint');
  const [listDialog, setListDialog] = useState<'new' | BoardColumn | null>(null);
  const [activeColumn, setActiveColumn] = useState(
    board.columns.find((column) => column.listType === 'in_progress')?.id ??
      board.columns[0]?.id ??
      '',
  );
  const [deleteTarget, setDeleteTarget] = useState<BoardColumn | null>(null);
  const { query, setQuery, priority, myWork, setMyWork, clearFilters, manualOrder } = filters;
  const tasks = selectBoardTasks(board.data.tasks, board.data.people, locale, filters, apiMode);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const {
    navigationToggleRef,
    searchRef,
    statusRef,
    summaryRef,
    detailsRef,
    registerTaskOpener,
    focusTask,
    focusNavigation,
    focusSearch,
    scrollToDetails,
  } = useBoardFocus();
  const draggingRef = useRef(false);
  const copy = boardCopy[locale];
  const selectedTask = board.data.tasks.find((task) => task.id === selectedId) ?? null;
  const visibleColumnId = board.columns.some((column) => column.id === activeColumn)
    ? activeColumn
    : (board.columns[0]?.id ?? '');
  const columnOptions = board.columns.map((column) => ({
    id: column.id,
    name: locale === 'fa' ? column.persian : column.name,
  }));

  useEffect(() => {
    const root = document.documentElement;
    const previousLang = root.lang;
    const previousDir = root.dir;
    const previousTitle = document.title;
    root.lang = locale;
    root.dir = locale === 'fa' ? 'rtl' : 'ltr';
    document.title = `${apiMode ? board.data.name : copy.sprint} — KarBoard`;
    return () => {
      root.lang = previousLang;
      root.dir = previousDir;
      document.title = previousTitle;
    };
  }, [locale, copy.sprint, apiMode, board.data.name]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const change = () => {
      setLeftOpen(!media.matches);
    };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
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
  function closeDetails() {
    setDetailsOpen(false);
    if (selectedTask) focusTask(selectedTask.id);
  }
  function closeNavigation() {
    setLeftOpen(false);
    if (!navigationDrawer) focusNavigation();
  }
  function toggleNavigation() {
    setLeftOpen((value) => !value);
  }
  function openNavigation() {
    setLeftOpen(true);
    focusNavigation();
  }
  function openCreate(columnId = board.columns[0]?.id ?? '') {
    if (!capabilities.taskWrites) return;
    setEditingTask(null);
    setTemplate(undefined);
    setCreatePresentation('sprint');
    setCreateTarget(columnId);
  }
  function selectTask(task: SprintTask) {
    setSelectedId(task.id);
    setDetailsOpen(true);
    if (navigationDrawer) scrollToDetails();
  }
  return (
    <div
      className="sprint-board"
      data-theme={theme}
      data-navigation-open={leftOpen && !navigationDrawer}
      data-details-open={detailsOpen && Boolean(selectedTask)}
      lang={locale}
      dir="ltr"
      onKeyDown={(event) => {
        if (event.defaultPrevented || document.querySelector('dialog[open]') || draggingRef.current)
          return;
        if (event.key === 'Escape') {
          if (detailsOpen) closeDetails();
          else if (leftOpen) closeNavigation();
        }
      }}
    >
      <div className="sprint-board-backdrop glass-showcase-backdrop" aria-hidden="true" />
      <a href="#sprint-workspace" className="sprint-skip-link">
        {locale === 'fa' ? 'رفتن به برد' : 'Skip to sprint board'}
      </a>
      <SprintBoardNavigation
        open={leftOpen}
        locale={locale}
        workspace={board.data.workspace}
        apiMode={apiMode}
        account={account}
        presentation={navigationDrawer ? 'drawer' : 'inline'}
        onOpen={openNavigation}
        onClose={closeNavigation}
        onProfile={() => (account ? account.onProfile() : setProfileOpen(true))}
      />
      <div className="sprint-app-main">
        <SprintBoardTopbar
          navigationToggleRef={navigationToggleRef}
          searchRef={searchRef}
          apiMode={apiMode}
          userName={account?.name}
          canCreate={capabilities.taskWrites && !api?.pending}
          locale={locale}
          theme={theme}
          navigationOpen={leftOpen}
          searchOpen={searchOpen}
          query={query}
          myWork={myWork}
          onQuery={setQuery}
          onMyWork={() => setMyWork((value) => !value)}
          onNavigation={toggleNavigation}
          onSearchToggle={() => setSearchOpen((value) => !value)}
          onTheme={toggleTheme}
          onLocale={onLocale}
          onCreate={() => openCreate()}
          onProfile={() => (account ? account.onProfile() : setProfileOpen(true))}
        />
        <main
          id="sprint-workspace"
          className="sprint-board-workspace"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
          tabIndex={-1}
        >
          <div className="sprint-board-content">
            <SprintBoardHeader
              locale={locale}
              apiMode={apiMode}
              boardName={board.data.name}
              description={board.data.description}
              workspaceId={apiMode ? board.data.workspaceId : undefined}
              boardCategory={board.data.category}
              backgroundColor={board.data.backgroundColor}
              sprintDurationDays={board.data.sprintDurationDays}
              sprintNumber={board.data.sprintNumber}
              isArchived={board.data.isArchived}
              timing={api?.status.data}
              options={api?.options.data}
              filters={filters}
              people={
                apiMode
                  ? (api?.members.data?.map((member) => ({
                      name: member.display_name,
                      ...(member.avatar ? { src: member.avatar } : {}),
                    })) ?? [])
                  : board.data.people
              }
            />
            {!apiMode && (
              <p className="sprint-order-hint" role="status">
                {locale === 'fa'
                  ? 'نسخهٔ نمایشی · تغییرات فقط در این نشست هستند.'
                  : 'Demo mode · Changes are local to this session.'}
              </p>
            )}
            {apiMode && api ? (
              <ApiBoardOverview api={api} locale={locale} summaryRef={summaryRef} />
            ) : (
              <SprintSummary data={board.data} locale={locale} mobileRef={summaryRef} />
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
              <div className="sprint-filter-summary" role="status">
                <span>
                  {api?.showingPreviousResults ? (
                    locale === 'fa' ? (
                      'نتایج قبلی'
                    ) : (
                      'Previous results'
                    )
                  ) : (
                    <>
                      {tasks.length} {locale === 'fa' ? 'وظیفه' : 'matching tasks'}
                      {tasks.length === 0 ? ` · ${copy.noMatches}` : ''}
                    </>
                  )}
                </span>
                <Button size="sm" variant="ghost" onClick={clearFilters}>
                  {copy.clear}
                </Button>
              </div>
            )}
            {detailsOpen && selectedId && !selectedTask && (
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
              <BoardColumns
                statusRef={statusRef}
                onTaskOpenRef={registerTaskOpener}
                columns={board.columns}
                tasks={tasks}
                people={board.data.people}
                locale={locale}
                selectedId={detailsOpen ? selectedId : null}
                activeColumnId={visibleColumnId}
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
            </BoardDragProvider>
          </div>
          <div
            ref={detailsRef}
            className="sprint-details-slot"
            data-open={detailsOpen && Boolean(selectedTask)}
          >
            <DetailsPanel
              boardId={board.data.boardId}
              capabilities={capabilities}
              assignmentRoster={assignmentRoster}
              onComplete={board.completeTask}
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
                      setCreateTarget(task.columnId);
                    },
                    onDelete: (task: SprintTask) => {
                      setDeleteError('');
                      setDeleteTask(task);
                    },
                  }
                : {})}
              mutationPending={api?.pending ?? false}
              readOnly={!capabilities.taskWrites || api?.pending === true}
              sprintNumber={board.data.sprintNumber ?? (apiMode ? undefined : 9)}
              task={selectedTask}
              open={detailsOpen}
              columns={columnOptions}
              people={board.data.people}
              locale={locale}
              onClose={closeDetails}
              onUpdate={async (id, changes) => {
                await board.updateTask(id, changes);
                if (changes.columnId) setActiveColumn(changes.columnId);
              }}
              onComment={board.addComment}
              onDuplicate={(task, presentation = 'sprint') => {
                setEditingTask(null);
                setCreatePresentation(presentation);
                setTemplate({
                  ...task,
                  title: `${task.title} (copy)`,
                  ...(apiMode ? { assigneeId: '', assigneeIds: [] } : {}),
                });
                setCreateTarget(task.columnId);
              }}
            />
          </div>
        </main>
        <SprintBoardMobileNavigation
          canCreate={capabilities.taskWrites && !api?.pending}
          locale={locale}
          onSprints={() => {
            setDetailsOpen(false);
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onBoard={() => {
            setDetailsOpen(false);
            statusRef.current?.scrollIntoView({ block: 'start' });
          }}
          onCreate={() => openCreate(visibleColumnId)}
          onProgress={() => summaryRef.current?.scrollIntoView({ block: 'start' })}
          onNavigation={toggleNavigation}
        />
      </div>
      <CreateTaskModal
        sprintNumber={board.data.sprintNumber ?? (apiMode ? undefined : 9)}
        disabled={!capabilities.taskWrites}
        editing={Boolean(editingTask)}
        {...(assignmentRoster
          ? { apiOptions: { labels: api?.labels.data ?? [], roster: assignmentRoster } }
          : {})}
        open={createTarget !== null}
        presentation={createPresentation}
        onClose={() => {
          setCreateTarget(null);
          setEditingTask(null);
          setTemplate(undefined);
        }}
        columns={columnOptions}
        initialColumnId={createTarget ?? board.columns[0]?.id ?? ''}
        people={board.data.people}
        {...(template ? { initialTask: template } : {})}
        locale={locale}
        onCreate={async (input) => {
          if (editingTask) {
            const { assigneeId, assigneeIds = assigneeId ? [assigneeId] : [], ...changes } = input;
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
                      setDetailsOpen(false);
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
      <Modal
        open={profileOpen && !apiMode}
        onClose={() => setProfileOpen(false)}
        title={copy.profile}
        description={copy.local}
        size="small"
      >
        {!apiMode && (
          <div className="flex items-center gap-3">
            <Avatar name="Aria Chen" />
            <div>
              <strong>Aria Chen</strong>
              <p className="text-sm text-text-muted">Staff Engineer · Acme Core Engine</p>
            </div>
          </div>
        )}
        <p className="text-sm text-text-muted">{copy.localDescription}</p>
      </Modal>
    </div>
  );
}
