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
  type SprintTask,
  type TaskInput,
} from '../../features/tasks/public-api';
import {
  mergeCardDetail,
  useCardDetails,
  type useSprintBoard,
} from '../../features/boards/hooks/useSprintBoard';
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
  BoardLocale,
  SprintBoardController,
} from '../../features/boards/types/board-types';
import '../styles/sprint-board.css';
import '../styles/sprint-board-navigation.css';
import '../styles/sprint-board-interactions.css';

export function SprintBoardView({
  board,
  filters,
  mode,
  locale,
  onLocale,
  api,
}: {
  board: SprintBoardController;
  filters: BoardFilterState;
  mode: 'api' | 'demo';
  locale: BoardLocale;
  onLocale: () => void;
  api?: ReturnType<typeof useSprintBoard>;
}) {
  const apiMode = mode === 'api';
  const capabilities = boardCapabilities(mode);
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
  const {
    query,
    setQuery,
    priority,
    setPriority,
    sort,
    setSort,
    myWork,
    setMyWork,
    clearFilters,
    manualOrder,
  } = filters;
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
  const selectedBaseTask = board.data.tasks.find((task) => task.id === selectedId) ?? null;
  const cardDetails = useCardDetails(
    board.data.boardId,
    selectedBaseTask ? selectedBaseTask.backendId : null,
    apiMode && detailsOpen && Boolean(selectedBaseTask),
  );
  const selectedTask =
    apiMode && selectedBaseTask && cardDetails.data
      ? mergeCardDetail(
          selectedBaseTask,
          cardDetails.data.detail,
          cardDetails.data.checklists,
          cardDetails.data.comments,
        )
      : selectedBaseTask;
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
      data-details-open="false"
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
        presentation={navigationDrawer ? 'drawer' : 'inline'}
        onOpen={openNavigation}
        onClose={closeNavigation}
        onProfile={() => setProfileOpen(true)}
      />
      <div className="sprint-app-main">
        <SprintBoardTopbar
          navigationToggleRef={navigationToggleRef}
          searchRef={searchRef}
          apiMode={apiMode}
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
          onProfile={() => setProfileOpen(true)}
        />
        <main
          id="sprint-workspace"
          className="sprint-board-workspace"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
        >
          <div className="sprint-board-content">
            <SprintBoardHeader
              locale={locale}
              apiMode={apiMode}
              boardName={board.data.name}
              boardCategory={board.data.category}
              backgroundColor={board.data.backgroundColor}
              sprintDurationDays={board.data.sprintDurationDays}
              sprintNumber={board.data.sprintNumber}
              isArchived={board.data.isArchived}
              people={apiMode ? [] : board.data.people}
              availablePriorities={api?.options.data?.priorities.map((p) => p.value)}
              priority={priority}
              onPriority={setPriority}
              sort={sort}
              onSort={setSort}
              myWork={myWork}
              onMyWork={() => setMyWork((value) => !value)}
            />
            <p className="sprint-order-hint" role="status">
              {apiMode
                ? locale === 'fa'
                  ? 'حالت API · ویرایش وظیفه پشتیبانی نمی‌شود. اعضا و هویت کاربر هنوز قابل دریافت نیستند.'
                  : 'API mode · Task writes unavailable. Membership and current-user identity are not available.'
                : locale === 'fa'
                  ? 'نسخهٔ نمایشی · تغییرات فقط در این نشست هستند.'
                  : 'Demo mode · Changes are local to this session.'}
            </p>
            {apiMode && board.data.description && <p>{board.data.description}</p>}
            {apiMode && api ? (
              <ApiBoardOverview
                api={api}
                filters={filters}
                locale={locale}
                summaryRef={summaryRef}
              />
            ) : (
              <SprintSummary data={board.data} locale={locale} mobileRef={summaryRef} />
            )}
            {board.columns.length === 0 && (
              <p role="status">
                {locale === 'fa' ? 'این برد فهرستی ندارد.' : 'This board has no lists.'}
              </p>
            )}
            {(query || priority || myWork || filters.category || filters.storyPoint !== null) && (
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
              onMoveTask={(id, columnId, index) => {
                board.moveTask(id, columnId, index);
                setActiveColumn(columnId);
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
                onCreate={openCreate}
                onAddList={() => setListDialog('new')}
                onRename={setListDialog}
                onReorder={(id, direction) => {
                  void Promise.resolve(board.reorderColumn(id, direction)).catch(() => {});
                }}
                apiMode={apiMode}
                mutationPending={api?.pending ?? false}
                onDelete={setDeleteTarget}
                onMoveTask={(id, columnId, index) => {
                  board.moveTask(id, columnId, index);
                  setActiveColumn(columnId);
                  focusTask(id);
                }}
                manualOrder={manualOrder && capabilities.taskWrites}
              />
            </BoardDragProvider>
          </div>
          <div ref={detailsRef} className="sprint-details-slot" data-open="false" hidden />
        </main>
        <TaskDetailsPanel
          readOnly={!capabilities.taskWrites}
          sprintNumber={board.data.sprintNumber ?? (apiMode ? undefined : 9)}
          task={selectedTask ?? null}
          open={detailsOpen && Boolean(selectedTask)}
          columns={columnOptions}
          people={board.data.people}
          labels={board.data.labels ?? []}
          locale={locale}
          features={{
            attachments: capabilities.cardAttachments,
            cover: capabilities.cardCover,
            startDate: capabilities.cardStartDate,
            labelColors: capabilities.labelColors,
          }}
          onClose={closeDetails}
          onUpdate={(id, changes) => {
            void Promise.resolve(board.updateTask(id, changes)).catch(() => {});
            if (changes.columnId) setActiveColumn(changes.columnId);
          }}
          onComment={(id, body) => {
            void Promise.resolve(board.addComment(id, body)).catch(() => {});
          }}
          {...(board.editComment
            ? {
                onEditComment: (taskId, commentId, body) => {
                  void Promise.resolve(board.editComment?.(taskId, commentId, body)).catch(
                    () => {},
                  );
                },
              }
            : {})}
          {...(board.deleteComment
            ? {
                onDeleteComment: (taskId, commentId) => {
                  void Promise.resolve(board.deleteComment?.(taskId, commentId)).catch(() => {});
                },
              }
            : {})}
          {...(board.setLabels
            ? {
                onLabelsChange: (next) => {
                  void Promise.resolve(board.setLabels?.(next)).catch(() => {});
                },
              }
            : {})}
          onDuplicate={(task, presentation = 'sprint') => {
            setCreatePresentation(presentation);
            setTemplate({ ...task, title: `${task.title} (copy)` });
            setCreateTarget(task.columnId);
          }}
        />
        <SprintBoardMobileNavigation
          canCreate={capabilities.taskWrites}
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
        open={createTarget !== null}
        presentation={createPresentation}
        onClose={() => {
          setCreateTarget(null);
          setTemplate(undefined);
        }}
        columns={columnOptions}
        initialColumnId={createTarget ?? board.columns[0]?.id ?? ''}
        people={board.data.people}
        {...(template ? { initialTask: template } : {})}
        locale={locale}
        onCreate={(input) => {
          board.createTask(input);
          setActiveColumn(input.columnId);
        }}
      />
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
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={copy.profile}
        description={
          apiMode
            ? locale === 'fa'
              ? 'هویت کاربر هنوز متصل نشده است.'
              : 'Current-user identity is not connected.'
            : copy.local
        }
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
        <p className="text-sm text-text-muted">
          {apiMode
            ? locale === 'fa'
              ? 'ورود در این مرحله پیاده‌سازی نمی‌شود.'
              : 'Login integration is deferred.'
            : copy.localDescription}
        </p>
      </Modal>
    </div>
  );
}
