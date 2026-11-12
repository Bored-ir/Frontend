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
import { useSprintBoard } from '../../features/boards/hooks/useSprintBoard';
import { useBoardFocus } from '../../features/boards/hooks/useBoardFocus';
import { useBoardFilters } from '../../features/boards/hooks/useBoardFilters';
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
import type { BoardColumn, BoardLocale } from '../../features/boards/types/board-types';
import '../styles/sprint-board.css';
import '../styles/sprint-board-navigation.css';
import '../styles/sprint-board-interactions.css';

export function SprintBoardPage() {
  const queryTheme = new URLSearchParams(window.location.search).get('theme');
  const { theme, toggleTheme } = useTheme(isTheme(queryTheme) ? queryTheme : undefined);
  const board = useSprintBoard();
  const [locale, setLocale] = useState<BoardLocale>(() =>
    new URLSearchParams(window.location.search).get('lang') === 'fa' ? 'fa' : 'en',
  );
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
  const [activeColumn, setActiveColumn] = useState('doing');
  const {
    query,
    setQuery,
    priority,
    setPriority,
    sort,
    setSort,
    myWork,
    setMyWork,
    tasks,
    clearFilters,
    manualOrder,
  } = useBoardFilters(board.data.tasks, board.data.people, locale);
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
    document.title = `${copy.sprint} — KarBoard`;
    return () => {
      root.lang = previousLang;
      root.dir = previousDir;
      document.title = previousTitle;
    };
  }, [locale, copy.sprint]);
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
  function openCreate(columnId = 'todo') {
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
        presentation={navigationDrawer ? 'drawer' : 'inline'}
        onOpen={openNavigation}
        onClose={closeNavigation}
        onProfile={() => setProfileOpen(true)}
      />
      <div className="sprint-app-main">
        <SprintBoardTopbar
          navigationToggleRef={navigationToggleRef}
          searchRef={searchRef}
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
          onLocale={() => setLocale((value) => (value === 'en' ? 'fa' : 'en'))}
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
              people={board.data.people}
              priority={priority}
              onPriority={setPriority}
              sort={sort}
              onSort={setSort}
              myWork={myWork}
              onMyWork={() => setMyWork((value) => !value)}
            />
            <SprintSummary data={board.data} locale={locale} mobileRef={summaryRef} />
            {(query || priority || myWork) && (
              <div className="sprint-filter-summary" role="status">
                <span>
                  {tasks.length} {locale === 'fa' ? 'وظیفه' : 'matching tasks'}
                  {tasks.length === 0 ? ` · ${copy.noMatches}` : ''}
                </span>
                <Button size="sm" variant="ghost" onClick={clearFilters}>
                  {copy.clear}
                </Button>
              </div>
            )}
            <BoardDragProvider
              onDraggingChange={(dragging) => {
                draggingRef.current = dragging;
              }}
              locale={locale}
              onMoveColumn={board.moveColumn}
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
                activeColumnId={activeColumn}
                onActiveColumnChange={setActiveColumn}
                onSelect={selectTask}
                onCreate={openCreate}
                onAddList={() => setListDialog('new')}
                onRename={setListDialog}
                onReorder={board.reorderColumn}
                onMoveTask={(id, columnId, index) => {
                  board.moveTask(id, columnId, index);
                  setActiveColumn(columnId);
                  focusTask(id);
                }}
                manualOrder={manualOrder}
              />
            </BoardDragProvider>
          </div>
          <div
            ref={detailsRef}
            className="sprint-details-slot"
            data-open={detailsOpen && Boolean(selectedTask)}
          >
            <TaskDetailsPanel
              task={selectedTask}
              open={detailsOpen}
              columns={columnOptions}
              people={board.data.people}
              locale={locale}
              onClose={closeDetails}
              onUpdate={(id, changes) => {
                board.updateTask(id, changes);
                if (changes.columnId) setActiveColumn(changes.columnId);
              }}
              onComment={board.addComment}
              onDuplicate={(task, presentation = 'sprint') => {
                setCreatePresentation(presentation);
                setTemplate({ ...task, title: `${task.title} (copy)` });
                setCreateTarget(task.columnId);
              }}
            />
          </div>
        </main>
        <SprintBoardMobileNavigation
          locale={locale}
          onSprints={() => {
            setDetailsOpen(false);
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onBoard={() => {
            setDetailsOpen(false);
            statusRef.current?.scrollIntoView({ block: 'start' });
          }}
          onCreate={() => openCreate(activeColumn)}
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
        initialColumnId={createTarget ?? 'todo'}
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
          onSave={(name) => {
            if (listDialog === 'new') setActiveColumn(board.addColumn(name));
            else board.renameColumn(listDialog.id, name);
          }}
        />
      )}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={copy.profile}
        description={copy.local}
        size="small"
      >
        <div className="flex items-center gap-3">
          <Avatar name="Aria Chen" />
          <div>
            <strong>Aria Chen</strong>
            <p className="text-sm text-text-muted">Staff Engineer · Acme Core Engine</p>
          </div>
        </div>
        <p className="text-sm text-text-muted">{copy.localDescription}</p>
      </Modal>
    </div>
  );
}
