import { formatTaskCardDate, formatTaskKey } from '../../tasks/public-api';
import { taskPriorityConfig } from '../../../shared/lib/task-priority';
import type { Ref } from 'react';
import { BoardColumnSlot, BoardStatusTab, BoardTaskSlot } from './BoardDragTargets';
import type { SprintTask, TaskPerson } from '../../tasks/public-api';
import { KanbanColumn } from '../../../shared/ui/compositions/KanbanColumn';
import { SprintTaskCard } from './SprintTaskCard';
import { Button } from '../../../shared/ui/primitives/Button';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import {
  CalendarIcon,
  CheckIcon,
  MoreIcon,
  PlusIcon,
  SprintIcon,
} from '../../../shared/ui/primitives/icons';
import type { BoardColumn, BoardLocale } from '../types/board-types';
import { labelColorStyles } from '../../tasks/lib/label-colors';
import type { TaskLabelColor } from '../../tasks/lib/card-defaults';
import { boardCopy, categoryClass } from '../lib/board-copy';

type Props = {
  columns: BoardColumn[];
  canManageLists?: boolean;
  canManageTasks?: boolean;
  apiMode?: boolean;
  mutationPending?: boolean;
  onDelete?: (column: BoardColumn) => void;
  tasks: SprintTask[];
  people: TaskPerson[];
  selectedId: string | null;
  activeColumnId: string;
  searchReveal: { columnId: string; query: string } | undefined;
  locale: BoardLocale;
  onActiveColumnChange: (id: string) => void;
  onSelect: (task: SprintTask) => void;
  onComplete?: ((id: string, completed: boolean) => Promise<void>) | undefined;
  onCreate: (columnId: string) => void;
  onAddList: () => void;
  onRename: (column: BoardColumn) => void;
  onReorder: (id: string, direction: -1 | 1) => void;
  onMoveTask: (id: string, columnId: string, index?: number) => void;
  onDeleteTask?: (task: SprintTask) => void;
  onArchiveTask?: (task: SprintTask) => void;
  manualOrder: boolean;
  statusRef: Ref<HTMLElement>;
  onTaskOpenRef: (id: string, element: HTMLButtonElement | null) => void;
};

export function BoardColumns({
  columns,
  apiMode = false,
  canManageLists = true,
  canManageTasks = true,
  mutationPending = false,
  onDelete,
  tasks,
  people,
  selectedId,
  activeColumnId,
  searchReveal,
  locale,
  onActiveColumnChange,
  onSelect,
  onComplete,
  onCreate,
  onAddList,
  onRename,
  onReorder,
  onMoveTask,
  onDeleteTask,
  onArchiveTask,
  manualOrder,
  statusRef,
  onTaskOpenRef,
}: Props) {
  const copy = boardCopy[locale];
  return (
    <>
      <h2 className="sr-only">{locale === 'fa' ? 'فهرست‌های وظایف' : 'Task lists'}</h2>
      <div className="sprint-mobile-lists">
        <nav
          ref={statusRef}
          className="sprint-status-navigation"
          aria-label={locale === 'fa' ? 'وضعیت وظایف' : 'Task statuses'}
        >
          {columns.map((column, index) => (
            <BoardStatusTab
              key={column.id}
              column={column}
              index={index}
              count={tasks.filter((task) => task.columnId === column.id).length}
              active={column.id === activeColumnId}
              revealForSearch={
                column.id === searchReveal?.columnId ? searchReveal.query : undefined
              }
              locale={locale}
              disabled={mutationPending || !canManageLists}
              taskDropDisabled={mutationPending || !canManageTasks}
              onSelect={() => onActiveColumnChange(column.id)}
            />
          ))}
        </nav>
        {canManageLists && (
          <Button
            variant="ghost"
            size="icon"
            disabled={mutationPending}
            onClick={onAddList}
            aria-label={copy.addList}
          >
            <PlusIcon />
          </Button>
        )}
      </div>
      {!manualOrder && !apiMode && (
        <p className="sprint-order-hint" role="status">
          {locale === 'fa'
            ? 'برای مرتب‌سازی کارت‌ها، فیلترها را پاک کنید و ترتیب دستی را انتخاب کنید.'
            : 'Clear filters and choose Manual sort to reorder cards.'}
        </p>
      )}
      <div
        className="sprint-columns"
        role="region"
        aria-label={locale === 'fa' ? 'فهرست‌های برد' : 'Sprint board lists'}
        tabIndex={0}
      >
        {columns.map((column, index) => {
          const columnTasks = tasks.filter((task) => task.columnId === column.id);
          const columnName = locale === 'fa' ? column.persian : column.name;
          const columnActions =
            locale === 'fa' ? `عملیات فهرست ${columnName}` : `${columnName} actions`;
          return (
            <BoardColumnSlot
              key={column.id}
              column={column}
              index={index}
              count={columnTasks.length}
              active={column.id === activeColumnId}
              locale={locale}
              disabled={mutationPending || !canManageLists}
              taskDropDisabled={mutationPending || !canManageTasks}
            >
              {(handle) => (
                <KanbanColumn
                  classNames={{
                    header: 'sprint-column-header',
                    titleGroup: 'sprint-column-title-group',
                    title: 'sprint-column-title',
                    count: 'sprint-column-count',
                    body: 'sprint-column-body',
                    empty: 'sprint-column-empty',
                    addButton: 'sprint-column-add',
                  }}
                  surface="glass"
                  title={columnName}
                  count={columnTasks.length}
                  emptyMessage={copy.empty}
                  className={`sprint-column tone-${column.tone}`}
                  indicator={<span className={`sprint-status-dot tone-${column.tone}`} />}
                  {...(canManageTasks && !mutationPending
                    ? { onAdd: () => onCreate(column.id) }
                    : {})}
                  addLabel={`+ ${copy.addTask}`}
                  headerActions={
                    <div className="sprint-column-actions">
                      {handle}
                      {(canManageLists || canManageTasks) && (
                        <DropdownMenu
                          label={columnActions}
                          trigger={
                            <Button
                              className="sprint-column-action"
                              variant="ghost"
                              size="icon"
                              aria-label={columnActions}
                            >
                              <MoreIcon />
                            </Button>
                          }
                          items={[
                            {
                              id: 'add',
                              disabled: !canManageTasks || mutationPending,
                              label: copy.addTask,
                              onSelect: () => onCreate(column.id),
                            },
                            {
                              id: 'rename',
                              disabled: !canManageLists || mutationPending,
                              label: copy.renameList,
                              onSelect: () => onRename(column),
                            },
                            ...(onDelete
                              ? [
                                  {
                                    id: 'delete',
                                    label: locale === 'fa' ? 'حذف فهرست' : 'Delete list',
                                    disabled: !canManageLists || mutationPending,
                                    onSelect: () => onDelete(column),
                                  },
                                ]
                              : []),
                            {
                              id: 'earlier',
                              label: copy.movePrevious,
                              disabled: !canManageLists || mutationPending || index === 0,
                              onSelect: () => onReorder(column.id, -1),
                            },
                            {
                              id: 'later',
                              label: copy.moveNext,
                              disabled:
                                !canManageLists || mutationPending || index === columns.length - 1,
                              onSelect: () => onReorder(column.id, 1),
                            },
                          ].filter(({ id }) => (id === 'add' ? canManageTasks : canManageLists))}
                        />
                      )}
                    </div>
                  }
                >
                  {columnTasks.map((task, taskIndex) => {
                    const assignees = people.filter((person) =>
                      (task.assigneeIds ?? [task.assigneeId]).includes(person.id),
                    );
                    const checked = task.checklist.filter((item) => item.completed).length;
                    const taskKey = formatTaskKey(task);
                    const taskActions =
                      locale === 'fa' ? `عملیات وظیفهٔ ${taskKey}` : `Actions for ${taskKey}`;
                    return (
                      <BoardTaskSlot
                        key={task.id}
                        id={task.id}
                        taskKey={taskKey}
                        title={task.title}
                        columnId={column.id}
                        index={taskIndex}
                        locale={locale}
                        disabled={!manualOrder || mutationPending || !canManageTasks}
                      >
                        <SprintTaskCard
                          openRef={(element) => onTaskOpenRef(task.id, element)}
                          title={task.title}
                          taskId={taskKey}
                          selected={selectedId === task.id}
                          onOpen={() => onSelect(task)}
                          completed={
                            task.isCompleted ?? (!apiMode && column.completion === 'complete')
                          }
                          completionLabel={
                            locale === 'fa'
                              ? `تکمیل وظیفهٔ ${task.title}`
                              : `Completed: ${task.title}`
                          }
                          completionPending={mutationPending}
                          onCompletedChange={
                            onComplete &&
                            ((completed) => {
                              void onComplete(task.id, completed).catch(() => {});
                            })
                          }
                          actions={
                            <DropdownMenu
                              label={taskActions}
                              trigger={
                                <Button variant="ghost" size="icon" aria-label={taskActions}>
                                  <MoreIcon />
                                </Button>
                              }
                              items={[
                                {
                                  id: 'add',
                                  disabled: !canManageTasks || mutationPending,
                                  label: copy.addTask,
                                  onSelect: () => onCreate(column.id),
                                },
                                {
                                  id: 'earlier',
                                  label:
                                    locale === 'fa' ? 'انتقال کارت به قبل' : 'Move card earlier',
                                  disabled:
                                    !canManageTasks ||
                                    mutationPending ||
                                    !manualOrder ||
                                    taskIndex === 0,
                                  onSelect: () => onMoveTask(task.id, column.id, taskIndex - 1),
                                },
                                {
                                  id: 'later',
                                  label: locale === 'fa' ? 'انتقال کارت به بعد' : 'Move card later',
                                  disabled:
                                    !canManageTasks ||
                                    mutationPending ||
                                    !manualOrder ||
                                    taskIndex === columnTasks.length - 1,
                                  onSelect: () => onMoveTask(task.id, column.id, taskIndex + 1),
                                },
                                ...columns
                                  .filter((item) => item.id !== column.id)
                                  .map((item) => ({
                                    id: `move-${item.id}`,
                                    disabled: !canManageTasks || mutationPending,
                                    label: `${locale === 'fa' ? 'انتقال به' : 'Move to'} ${locale === 'fa' ? item.persian : item.name}`,
                                    onSelect: () => onMoveTask(task.id, item.id),
                                  })),
                                ...(onArchiveTask
                                  ? [
                                      {
                                        id: 'archive',
                                        label: copy.archiveTask,
                                        disabled: !canManageTasks || mutationPending,
                                        onSelect: () => onArchiveTask(task),
                                      },
                                    ]
                                  : []),
                                ...(onDeleteTask
                                  ? [
                                      {
                                        id: 'remove',
                                        label: copy.removeTask,
                                        danger: true,
                                        disabled: !canManageTasks || mutationPending,
                                        onSelect: () => onDeleteTask(task),
                                      },
                                    ]
                                  : []),
                              ]}
                            />
                          }
                          priority={{
                            value: task.priority,
                            label: taskPriorityConfig[task.priority][locale],
                          }}
                          tags={
                            task.labels?.length
                              ? task.labels.map((label) => ({
                                  label: label.name,
                                  color:
                                    label.color && label.color in labelColorStyles
                                      ? (label.color as TaskLabelColor)
                                      : ('blue' as const),
                                }))
                              : task.category
                                ? [
                                    {
                                      label: task.category,
                                      className: categoryClass(task.category),
                                    },
                                  ]
                                : []
                          }
                          people={assignees.map((person) =>
                            apiMode ? { ...person } : { name: person.name },
                          )}
                          {...(task.comments.length ? { commentCount: task.comments.length } : {})}
                          {...(task.checklist.length
                            ? {
                                progress: {
                                  value: checked,
                                  max: task.checklist.length,
                                  label: `${task.title} checklist`,
                                },
                              }
                            : {})}
                          metadata={
                            <>
                              {task.points !== null && (
                                <span aria-label={`${task.points} points`}>
                                  <SprintIcon />
                                  {task.points}
                                </span>
                              )}
                              {apiMode && task.checklistSummary && (
                                <span
                                  aria-label={
                                    locale === 'fa' ? 'خلاصهٔ زیرکارها' : 'Checklist summary'
                                  }
                                >
                                  <CheckIcon />
                                  {task.checklistSummary.completed}/{task.checklistSummary.total}
                                </span>
                              )}
                              {task.checklist.length > 0 && (
                                <span
                                  aria-label={`${checked} of ${task.checklist.length} subtasks complete`}
                                >
                                  <CheckIcon />
                                  {checked}/{task.checklist.length}
                                </span>
                              )}
                              {task.dueDate && (
                                <span aria-label={`Due ${task.dueDate}`}>
                                  <CalendarIcon />
                                  <bdi>
                                    {formatTaskCardDate(
                                      task.dueDate,
                                      locale === 'fa' ? 'fa-IR' : 'en-US',
                                    )}
                                  </bdi>
                                </span>
                              )}
                            </>
                          }
                        />
                      </BoardTaskSlot>
                    );
                  })}
                </KanbanColumn>
              )}
            </BoardColumnSlot>
          );
        })}
        {canManageLists && (
          <Button
            variant="ghost"
            className="sprint-add-list"
            disabled={mutationPending}
            onClick={onAddList}
            aria-label={copy.addList}
          >
            <PlusIcon />
            <span>{copy.addList}</span>
          </Button>
        )}
      </div>
    </>
  );
}
