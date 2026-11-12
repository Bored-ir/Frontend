import { BoardColumnSlot, BoardStatusTab, BoardTaskSlot } from './BoardDragTargets';
import type { SprintTask, TaskPerson } from '../../tasks/public-api';
import { KanbanColumn } from '../../../shared/ui/compositions/KanbanColumn';
import { TaskCard } from '../../../shared/ui/primitives/TaskCard';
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
import { boardCopy, categoryClass } from '../lib/board-copy';

type Props = {
  columns: BoardColumn[];
  tasks: SprintTask[];
  people: TaskPerson[];
  selectedId: string | null;
  activeColumnId: string;
  locale: BoardLocale;
  onActiveColumnChange: (id: string) => void;
  onSelect: (task: SprintTask) => void;
  onCreate: (columnId: string) => void;
  onAddList: () => void;
  onRename: (column: BoardColumn) => void;
  onReorder: (id: string, direction: -1 | 1) => void;
  onMoveTask: (id: string, columnId: string, index: number) => void;
  manualOrder: boolean;
};

export function BoardColumns({
  columns,
  tasks,
  people,
  selectedId,
  activeColumnId,
  locale,
  onActiveColumnChange,
  onSelect,
  onCreate,
  onAddList,
  onRename,
  onReorder,
  onMoveTask,
  manualOrder,
}: Props) {
  const copy = boardCopy[locale];
  return (
    <>
      <nav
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
            locale={locale}
            onSelect={() => onActiveColumnChange(column.id)}
          />
        ))}
        <Button variant="ghost" size="icon" onClick={onAddList} aria-label={copy.addList}>
          <PlusIcon />
        </Button>
      </nav>
      {!manualOrder && (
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
          return (
            <BoardColumnSlot
              key={column.id}
              column={column}
              index={index}
              count={columnTasks.length}
              active={column.id === activeColumnId}
              locale={locale}
            >
              {(handle) => (
                <KanbanColumn
                  surface="glass"
                  title={locale === 'fa' ? column.persian : column.name}
                  count={columnTasks.length}
                  emptyMessage={copy.empty}
                  className={`sprint-column tone-${column.tone}`}
                  indicator={<span className={`sprint-status-dot tone-${column.tone}`} />}
                  onAdd={() => onCreate(column.id)}
                  addLabel={`+ ${copy.addTask}`}
                  headerActions={
                    <div className="sprint-column-actions">
                      {handle}
                      <DropdownMenu
                        label={`${column.name} actions`}
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`${column.name} actions`}>
                            <MoreIcon />
                          </Button>
                        }
                        items={[
                          { id: 'add', label: copy.addTask, onSelect: () => onCreate(column.id) },
                          {
                            id: 'rename',
                            label: copy.renameList,
                            onSelect: () => onRename(column),
                          },
                          {
                            id: 'earlier',
                            label: copy.movePrevious,
                            disabled: index === 0,
                            onSelect: () => onReorder(column.id, -1),
                          },
                          {
                            id: 'later',
                            label: copy.moveNext,
                            disabled: index === columns.length - 1,
                            onSelect: () => onReorder(column.id, 1),
                          },
                        ]}
                      />
                    </div>
                  }
                >
                  {columnTasks.map((task, taskIndex) => {
                    const assignee = people.find((person) => person.id === task.assigneeId);
                    const checked = task.checklist.filter((item) => item.completed).length;
                    return (
                      <BoardTaskSlot
                        key={task.id}
                        id={task.id}
                        taskKey={task.key}
                        title={task.title}
                        columnId={column.id}
                        index={taskIndex}
                        locale={locale}
                        disabled={!manualOrder}
                      >
                        <TaskCard
                          layout="sprint"
                          title={task.title}
                          taskId={task.key}
                          selected={selectedId === task.id}
                          onOpen={() => onSelect(task)}
                          completed={column.completion === 'complete'}
                          actions={
                            <DropdownMenu
                              label={`Actions for ${task.key}`}
                              trigger={
                                <Button
                                  variant="outline"
                                  size="icon"
                                  aria-label={`Actions for ${task.key}`}
                                >
                                  <MoreIcon />
                                </Button>
                              }
                              items={[
                                {
                                  id: 'details',
                                  label: copy.taskDetails,
                                  onSelect: () => onSelect(task),
                                },
                                {
                                  id: 'add',
                                  label: copy.addTask,
                                  onSelect: () => onCreate(column.id),
                                },
                                {
                                  id: 'earlier',
                                  label:
                                    locale === 'fa' ? 'انتقال کارت به قبل' : 'Move card earlier',
                                  disabled: !manualOrder || taskIndex === 0,
                                  onSelect: () => onMoveTask(task.id, column.id, taskIndex - 1),
                                },
                                {
                                  id: 'later',
                                  label: locale === 'fa' ? 'انتقال کارت به بعد' : 'Move card later',
                                  disabled: !manualOrder || taskIndex === columnTasks.length - 1,
                                  onSelect: () => onMoveTask(task.id, column.id, taskIndex + 1),
                                },
                                ...columns
                                  .filter((item) => item.id !== column.id)
                                  .map((item) => ({
                                    id: `move-${item.id}`,
                                    label: `${locale === 'fa' ? 'انتقال به' : 'Move to'} ${locale === 'fa' ? item.persian : item.name}`,
                                    onSelect: () =>
                                      onMoveTask(task.id, item.id, Number.MAX_SAFE_INTEGER),
                                  })),
                              ]}
                            />
                          }
                          priority={{
                            value: task.priority,
                            label:
                              locale === 'fa'
                                ? { urgent: 'فوری', high: 'زیاد', medium: 'متوسط', low: 'کم' }[
                                    task.priority
                                  ]
                                : task.priority.charAt(0).toUpperCase() + task.priority.slice(1),
                          }}
                          tags={task.categories.map((label) => ({
                            label,
                            className: categoryClass(label),
                          }))}
                          people={assignee ? [{ name: assignee.name }] : []}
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
                                  <bdi>{task.dueDate.slice(5).replace('-', '/')}</bdi>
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
        <Button
          variant="ghost"
          className="sprint-add-list"
          onClick={onAddList}
          aria-label={copy.addList}
        >
          <PlusIcon />
          <span>{copy.addList}</span>
        </Button>
      </div>
    </>
  );
}
