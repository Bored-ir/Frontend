import { LoadingStatus } from '../../../shared/ui/feedback/LoadingStatus';
import { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { Language } from '../../../shared/config/locale';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import { createAttachmentFromFile } from '../../tasks/lib/create-attachment';
import type { CardAttachment } from '../../tasks/lib/card-defaults';
import { BoardColumns } from '../../boards/components/BoardColumns';
import { BoardDragProvider } from '../../boards/components/BoardDragProvider';
import { DeleteBoardListModal } from '../../boards/components/DeleteBoardListModal';
import { ListNameModal } from '../../boards/components/ListNameModal';
import { useBoardFocus } from '../../boards/hooks/useBoardFocus';
import { selectBoardTasks, useBoardFilters } from '../../boards/hooks/useBoardFilters';
import { useLandingDemoSprintBoard } from '../hooks/useLandingDemoSprintBoard';
import { boardCapabilities } from '../../boards/lib/board-capabilities';
import type { BoardColumn, SprintBoardData } from '../../boards/types/board-types';
import type { SprintTask, TaskInput } from '../../tasks/public-api';
import { landingCopy } from '../landing-copy';
import { createLandingSprintPreviewFixture } from '../landing-preview-fixture';
import '../../../app/styles/sprint-board.css';
import '../../../app/styles/sprint-board-interactions.css';

const CreateTaskModal = lazy(() =>
  import('../../tasks/components/CreateTaskModal').then((m) => ({ default: m.CreateTaskModal })),
);
const TaskDetailsPanel = lazy(() =>
  import('../../tasks/components/TaskDetailsPanel').then((m) => ({ default: m.TaskDetailsPanel })),
);

function useLandingPreviewScale(language: Language, fitWidth: string) {
  const stageRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const fit = fitRef.current;
    if (!stage || !fit) return;

    const resetStageScroll = () => {
      stage.scrollTop = 0;
      stage.scrollLeft = 0;
    };

    const applyScale = () => {
      const compact = window.matchMedia('(max-width: 767px)').matches;
      if (compact) {
        fit.style.width = '';
        fit.style.transform = '';
        fit.style.transformOrigin = '';
        fit.style.marginInlineEnd = '';
        fit.style.marginBottom = '';
        stage.style.height = '';
        resetStageScroll();
        return;
      }

      fit.style.width = fitWidth;
      fit.style.marginInlineEnd = '0px';
      fit.style.marginBottom = '0px';
      fit.style.transform = 'none';
      if (fit.offsetWidth === 0 || stage.clientWidth === 0) {
        fit.style.transform = '';
        resetStageScroll();
        return;
      }

      const scale = Math.min(1, stage.clientWidth / fit.offsetWidth);
      const scaledHeight = Math.ceil(fit.offsetHeight * scale);
      fit.style.transformOrigin = language === 'fa' ? 'top right' : 'top left';
      fit.style.transform = `scale(${scale})`;
      fit.style.marginInlineEnd = `${fit.offsetWidth * scale - fit.offsetWidth}px`;
      fit.style.marginBottom = `${scaledHeight - fit.offsetHeight}px`;
      const nextHeight = `${scaledHeight}px`;
      if (stage.style.height !== nextHeight) stage.style.height = nextHeight;
      resetStageScroll();
    };

    applyScale();
    const observer = new ResizeObserver(applyScale);
    observer.observe(stage);
    observer.observe(fit);
    window.addEventListener('resize', applyScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', applyScale);
    };
  }, [fitWidth, language]);

  return { stageRef, fitRef };
}

type LandingBoardPreviewProps = {
  language: Language;
  createFixture?: () => SprintBoardData;
  label?: string;
  fitWidth?: string;
  seedAttachments?: Record<string, CardAttachment[]>;
};

function LandingKanbanPreviewBoard({
  language,
  createFixture = createLandingSprintPreviewFixture,
  label,
  fitWidth = '48rem',
  seedAttachments = {},
}: LandingBoardPreviewProps) {
  const copy = landingCopy(language);
  const locale = language;
  const { stageRef, fitRef } = useLandingPreviewScale(language, fitWidth);
  const [attachmentsByTask, setAttachmentsByTask] = useState(seedAttachments);
  const toast = useToast();
  const board = useLandingDemoSprintBoard(createFixture);
  const filters = useBoardFilters();
  const capabilities = boardCapabilities('demo');
  const { statusRef, registerTaskOpener, getTaskOpener, focusTask } = useBoardFocus();
  const [detailsRequested, setDetailsRequested] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeColumnId, setActiveColumnId] = useState(
    board.columns.find((column) => column.listType === 'in_progress')?.id ??
      board.columns[0]?.id ??
      '',
  );
  const [createTarget, setCreateTarget] = useState<string | null>(null);
  const [template, setTemplate] = useState<TaskInput | undefined>();
  const [listDialog, setListDialog] = useState<'new' | BoardColumn | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BoardColumn | null>(null);

  const tasks = selectBoardTasks(board.data.tasks, board.data.people, locale, filters, false);
  const selectedTask = board.data.tasks.find((task) => task.id === selectedId) ?? null;
  const columnOptions = board.columns.map((column) => ({
    id: column.id,
    name: locale === 'fa' ? column.persian : column.name,
  }));
  const getCardReturnFocus = useCallback(
    () => (selectedId ? getTaskOpener(selectedId) : undefined),
    [getTaskOpener, selectedId],
  );

  function archiveCard(task: SprintTask) {
    void board
      .archiveTask(task.id, true)
      .then(() => {
        if (selectedId === task.id) setSelectedId(null);
        toast.push({
          title: locale === 'fa' ? 'کارت بایگانی شد' : 'Card archived',
          tone: 'success',
        });
      })
      .catch((error: unknown) => {
        toast.push({
          title:
            error instanceof Error && error.message.trim()
              ? error.message
              : locale === 'fa'
                ? 'بایگانی کارت ممکن نبود.'
                : 'Could not archive the card.',
          tone: 'error',
        });
      });
  }

  return (
    <figure className="landing-preview" aria-label={label ?? copy.previewLabel}>
      <div className="landing-preview-stage" ref={stageRef}>
        <div className="landing-preview-fit" ref={fitRef}>
          <div
            className="sprint-board landing-product-board"
            dir={locale === 'fa' ? 'rtl' : 'ltr'}
            lang={locale}
          >
            <div className="sprint-board-content">
              <BoardDragProvider
                locale={locale}
                onDraggingChange={() => {}}
                canMoveLists={capabilities.listWrites}
                canMoveTasks={capabilities.taskWrites}
                onMoveColumn={board.moveColumn}
                onMoveTask={(id, columnId, index) => {
                  board.moveTask(id, columnId, index);
                  setActiveColumnId(columnId);
                }}
              >
                <BoardColumns
                  statusRef={statusRef}
                  onTaskOpenRef={registerTaskOpener}
                  columns={board.columns}
                  tasks={tasks}
                  people={board.data.people}
                  locale={locale}
                  selectedId={selectedId}
                  activeColumnId={activeColumnId}
                  searchReveal={undefined}
                  onActiveColumnChange={setActiveColumnId}
                  onSelect={(task) => {
                    setDetailsRequested(true);
                    setSelectedId(task.id);
                  }}
                  onComplete={capabilities.taskCompletion ? board.completeTask : undefined}
                  onCreate={(columnId) => {
                    setTemplate(undefined);
                    setCreateTarget(columnId);
                  }}
                  onAddList={() => setListDialog('new')}
                  onRename={setListDialog}
                  onReorder={(id, direction) => board.reorderColumn(id, direction)}
                  canManageLists={capabilities.listWrites}
                  canManageTasks={capabilities.taskWrites}
                  onDelete={setDeleteTarget}
                  onArchiveTask={archiveCard}
                  onMoveTask={(id, columnId, index) => {
                    board.moveTask(id, columnId, index);
                    setActiveColumnId(columnId);
                    focusTask(id);
                  }}
                  manualOrder={filters.manualOrder}
                />
              </BoardDragProvider>
            </div>
          </div>
        </div>
      </div>
      {detailsRequested && (
        <Suspense fallback={<LoadingStatus language={locale} />}>
          <TaskDetailsPanel
            task={selectedTask}
            open={Boolean(selectedTask)}
            columns={columnOptions}
            people={board.data.people}
            locale={locale}
            attachments={selectedId ? (attachmentsByTask[selectedId] ?? []) : []}
            onClose={() => setSelectedId(null)}
            getReturnFocus={getCardReturnFocus}
            onUpdate={async (id, changes) => {
              await board.updateTask(id, changes);
              if (changes.columnId) setActiveColumnId(changes.columnId);
            }}
            onUploadAttachments={async (files) => {
              if (!selectedId) return;
              const created = files.map((file) => createAttachmentFromFile(file));
              setAttachmentsByTask((current) => ({
                ...current,
                [selectedId]: [...(current[selectedId] ?? []), ...created],
              }));
            }}
            onDeleteAttachment={async (id) => {
              if (!selectedId) return;
              setAttachmentsByTask((current) => ({
                ...current,
                [selectedId]: (current[selectedId] ?? []).filter((item) => item.id !== id),
              }));
            }}
            onComment={board.addComment}
            canComment={capabilities.comments}
            canToggleChecklist={capabilities.checklistToggle}
            canManageChecklists={capabilities.checklistManagement}
            onComplete={board.completeTask}
            onArchive={archiveCard}
            onDuplicate={(task) => {
              setTemplate({
                ...task,
                title: `${task.title} (copy)`,
              });
              setCreateTarget(task.columnId);
            }}
            sprintNumber={board.data.sprintNumber}
          />
        </Suspense>
      )}
      {createTarget !== null && (
        <Suspense fallback={<LoadingStatus language={locale} />}>
          <CreateTaskModal
            sprintNumber={board.data.sprintNumber}
            activeSprint
            open
            presentation="sprint"
            onClose={() => {
              setCreateTarget(null);
              setTemplate(undefined);
            }}
            columns={columnOptions}
            initialColumnId={createTarget}
            people={board.data.people}
            {...(template ? { initialTask: template } : {})}
            locale={locale}
            onCreate={async (input) => {
              await board.createTask(input);
              setActiveColumnId(input.columnId);
            }}
          />
        </Suspense>
      )}
      {listDialog && (
        <ListNameModal
          locale={locale}
          onClose={() => setListDialog(null)}
          rename={listDialog !== 'new'}
          initialName={listDialog === 'new' ? '' : listDialog.name}
          onSave={async (name) => {
            if (listDialog === 'new') setActiveColumnId(await board.addColumn(name));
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
    </figure>
  );
}

export function LandingKanbanPreview(props: LandingBoardPreviewProps) {
  return (
    <ToastProvider language={props.language}>
      <LandingKanbanPreviewBoard {...props} />
    </ToastProvider>
  );
}
