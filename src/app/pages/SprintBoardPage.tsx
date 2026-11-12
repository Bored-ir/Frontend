import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../shared/hooks/useTheme';
import { isTheme } from '../../shared/config/theme';
import { Button } from '../../shared/ui/primitives/Button';
import { Avatar } from '../../shared/ui/primitives/Avatar';
import { Modal } from '../../shared/ui/overlays/Modal';
import {
  BoardIcon,
  ChartIcon,
  PlusIcon,
  SidebarIcon,
  SprintIcon,
} from '../../shared/ui/primitives/icons';
import {
  CreateTaskModal,
  TaskDetailsPanel,
  type SprintTask,
  type TaskInput,
} from '../../features/tasks/public-api';
import { useSprintBoard } from '../../features/boards/hooks/useSprintBoard';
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
import type { PriorityTone } from '../../shared/ui/primitives/Badge';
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
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState<PriorityTone | ''>('');
  const [sort, setSort] = useState<'manual' | 'priority' | 'title'>('manual');
  const [myWork, setMyWork] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const copy = boardCopy[locale];
  const selectedTask = board.data.tasks.find((task) => task.id === selectedId) ?? null;
  const columnOptions = board.columns.map((column) => ({
    id: column.id,
    name: locale === 'fa' ? column.persian : column.name,
  }));
  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
  const tasks = board.data.tasks
    .filter((task) => {
      const assignee = board.data.people.find((person) => person.id === task.assigneeId);
      return (
        (!priority || task.priority === priority) &&
        (!myWork || task.assigneeId === 'aria') &&
        `${task.key} ${task.title} ${task.categories.join(' ')} ${assignee?.name ?? ''}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase())
      );
    })
    .sort((a, b) =>
      sort === 'priority'
        ? priorityOrder[a.priority] - priorityOrder[b.priority] || a.order - b.order
        : sort === 'title'
          ? a.title.localeCompare(b.title, locale)
          : a.order - b.order,
    );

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
  function closeDetails() {
    setDetailsOpen(false);
    requestAnimationFrame(() => {
      if (selectedTask)
        mainRef.current
          ?.querySelector<HTMLButtonElement>(
            `.sprint-task-card[data-task-key="${CSS.escape(selectedTask.key)}"] .sprint-task-card__open`,
          )
          ?.focus({ preventScroll: true });
    });
  }
  function closeNavigation() {
    setLeftOpen(false);
    if (!navigationDrawer)
      requestAnimationFrame(() =>
        mainRef.current?.querySelector<HTMLButtonElement>('.sprint-navigation-toggle')?.focus(),
      );
  }
  function toggleNavigation() {
    setLeftOpen((value) => !value);
  }
  function openNavigation() {
    setLeftOpen(true);
    requestAnimationFrame(() =>
      mainRef.current?.querySelector<HTMLButtonElement>('.sprint-navigation-toggle')?.focus(),
    );
  }
  function openCreate(columnId = 'todo') {
    setTemplate(undefined);
    setCreatePresentation('sprint');
    setCreateTarget(columnId);
  }
  function selectTask(task: SprintTask) {
    setSelectedId(task.id);
    setDetailsOpen(true);
    if (window.matchMedia('(max-width: 767px)').matches)
      requestAnimationFrame(() =>
        mainRef.current?.querySelector('.sprint-task-details')?.scrollIntoView({
          block: 'start',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'instant'
            : 'smooth',
        }),
      );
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
        if (
          event.defaultPrevented ||
          document.querySelector('dialog[open]') ||
          mainRef.current?.querySelector('.sprint-drag-workspace[data-dragging="true"]')
        )
          return;
        if (event.key === 'Escape') {
          if (detailsOpen) closeDetails();
          else if (leftOpen) closeNavigation();
        }
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          setSearchOpen(true);
          requestAnimationFrame(() =>
            mainRef.current
              ?.querySelector<HTMLInputElement>('.sprint-global-search input')
              ?.focus(),
          );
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
      <div className="sprint-app-main" ref={mainRef}>
        <SprintBoardTopbar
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
            <SprintSummary data={board.data} locale={locale} />
            {(query || priority || myWork) && (
              <div className="sprint-filter-summary" role="status">
                <span>
                  {tasks.length} {locale === 'fa' ? 'وظیفه' : 'matching tasks'}
                  {tasks.length === 0 ? ` · ${copy.noMatches}` : ''}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setQuery('');
                    setPriority('');
                    setMyWork(false);
                  }}
                >
                  {copy.clear}
                </Button>
              </div>
            )}
            <BoardDragProvider
              locale={locale}
              onMoveColumn={board.moveColumn}
              onMoveTask={(id, columnId, index) => {
                board.moveTask(id, columnId, index);
                setActiveColumn(columnId);
              }}
            >
              <BoardColumns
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
                  requestAnimationFrame(() =>
                    mainRef.current
                      ?.querySelector<HTMLButtonElement>(
                        `[data-task-id="${CSS.escape(id)}"] .sprint-task-card__open`,
                      )
                      ?.focus({ preventScroll: true }),
                  );
                }}
                manualOrder={sort === 'manual' && !query && !priority && !myWork}
              />
            </BoardDragProvider>
          </div>
          <div className="sprint-details-slot" data-open={detailsOpen && Boolean(selectedTask)}>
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
        <nav
          className="sprint-bottom-navigation"
          dir={locale === 'fa' ? 'rtl' : 'ltr'}
          aria-label={locale === 'fa' ? 'ناوبری همراه' : 'Mobile navigation'}
        >
          <Button
            variant="ghost"
            aria-current="page"
            onClick={() => {
              setDetailsOpen(false);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          >
            <SprintIcon />
            <span>{copy.sprints}</span>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setDetailsOpen(false);
              mainRef.current
                ?.querySelector('.sprint-status-navigation')
                ?.scrollIntoView({ block: 'start' });
            }}
          >
            <BoardIcon />
            <span>{locale === 'fa' ? 'برد' : 'Board'}</span>
          </Button>
          <Button
            className="sprint-mobile-create"
            aria-label={copy.create}
            onClick={() => openCreate(activeColumn)}
          >
            <PlusIcon />
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              mainRef.current
                ?.querySelector('.sprint-mobile-summary')
                ?.scrollIntoView({ block: 'start' })
            }
          >
            <ChartIcon />
            <span>{locale === 'fa' ? 'پیشرفت' : 'Progress'}</span>
          </Button>
          <Button variant="ghost" aria-label={copy.openNavigation} onClick={toggleNavigation}>
            <SidebarIcon />
            <span>{locale === 'fa' ? 'بیشتر' : 'More'}</span>
          </Button>
        </nav>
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
