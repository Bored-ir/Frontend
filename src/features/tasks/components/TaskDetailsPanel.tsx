import { TaskAssigneesPopover } from './TaskAssigneesPopover';
import { TaskDueDateField } from './TaskDueDateField';
import { taskPriorityConfig } from '../../../shared/lib/task-priority';
import { formatTaskKey } from '../lib/task-key';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SidePanel } from '../../../shared/ui/overlays/SidePanel';
import { AssignPopover } from '../../../shared/ui/overlays/Popover';

import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { Checklist } from '../../../shared/ui/compositions/Checklist';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Badge, PriorityChip } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField, TextInput } from '../../../shared/ui/primitives/Input';
import { ExpandIcon, MoreIcon, SprintIcon, TrashIcon } from '../../../shared/ui/primitives/icons';
import { taskPriorities } from '../lib/task-form';
import { formatChecklistCompletion } from '../lib/task-checklist';
import type {
  SprintTask,
  TaskColumnOption,
  TaskInput,
  TaskPerson,
  TaskAssignmentRoster as Roster,
} from '../types/task-types';
import { TaskActivity } from './TaskActivity';
import { TaskDescription } from './TaskDescription';
import './task-details.css';

export type TaskDetailsPanelProps = {
  resources?: ReactNode;
  checklist?: ReactNode;
  assignmentRoster?: Roster | undefined;
  onComplete?: ((id: string, completed: boolean) => Promise<void>) | undefined;
  onEdit?: (task: SprintTask) => void;
  onDelete?: (task: SprintTask) => void;
  task: SprintTask | null;
  open: boolean;
  columns: TaskColumnOption[];
  people: TaskPerson[];
  locale: 'en' | 'fa';
  onClose: () => void;
  onUpdate: (id: string, changes: Partial<TaskInput>) => void | Promise<void>;
  onComment: (id: string, body: string) => void | Promise<void>;
  readOnly?: boolean;
  sprintNumber?: number | undefined;
  onDuplicate: (task: SprintTask, presentation?: 'sprint' | 'dossier') => void;
};

export function TaskDetailsPanel({
  resources,
  checklist,
  assignmentRoster,
  onComplete,
  onEdit,
  onDelete,
  task,
  open,
  columns,
  people,
  locale,
  onClose,
  onUpdate,
  onComment,
  onDuplicate,
  readOnly = false,
  sprintNumber,
}: TaskDetailsPanelProps) {
  const [dossier, setDossier] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [descriptionDrafts, setDescriptionDrafts] = useState<Record<string, string>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const wasExpanded = useRef(false);
  useEffect(() => {
    if (dossier) {
      wasExpanded.current = true;
      return;
    }
    if (!wasExpanded.current || !open) return;
    wasExpanded.current = false;
    const frame = requestAnimationFrame(() =>
      expandButtonRef.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [dossier, open]);
  const fa = locale === 'fa';
  if (!task) return null;
  const cycleNumber = readOnly ? task.sprintNumber : sprintNumber;
  const assignees = (task.assigneeIds ?? [task.assigneeId]).filter(Boolean).map((id) => ({
    id,
    name: people.find((person) => person.id === id)?.name ?? `#${id}`,
  }));
  const assignee = assignees[0];
  const update = (changes: Partial<TaskInput>) => {
    if (!readOnly) return onUpdate(task.id, changes);
  };
  return (
    <SidePanel
      presentation={dossier ? 'centered' : 'docked'}
      surface="glass"
      classNames={
        dossier
          ? {}
          : {
              header: 'sprint-detail-header',
              body: 'sprint-detail-body',
              closeButton: 'sprint-detail-close',
            }
      }
      open={open}
      title={fa ? 'جزئیات وظیفه' : 'Task details'}
      onClose={dossier ? () => setDossier(false) : onClose}
      closeLabel={
        dossier
          ? fa
            ? 'بستن جزئیات بازشده'
            : 'Close expanded task details'
          : fa
            ? 'بستن جزئیات وظیفه'
            : 'Close task details'
      }
      className={`sprint-task-details${dossier ? ' sprint-task-dossier' : ''}`}
      header={
        <>
          <div className="sprint-detail-chips">
            {(
              task.labels?.map((label) => label.name) ?? (task.category ? [task.category] : [])
            ).map((category) => (
              <Badge key={category} tone="primary">
                {category}
              </Badge>
            ))}
            <PriorityChip
              priority={task.priority}
              label={
                fa
                  ? `اولویت ${taskPriorityConfig[task.priority].fa}`
                  : `${taskPriorityConfig[task.priority].en} Priority`
              }
            />
          </div>
          <div className="sprint-detail-actions">
            <Button
              variant="ghost"
              size="icon"
              ref={expandButtonRef}
              aria-label={dossier ? 'Close task dossier' : 'Open task dossier'}
              aria-pressed={dossier}
              onClick={() => setDossier((value) => !value)}
            >
              <ExpandIcon />
            </Button>
            <DropdownMenu
              label={fa ? 'گزینه‌های وظیفه' : 'Task actions'}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'گزینه‌های وظیفه' : 'Task actions'}
                >
                  <MoreIcon />
                </Button>
              }
              items={[
                {
                  id: 'edit',
                  disabled: readOnly,
                  label: fa ? 'ویرایش عنوان' : 'Edit title',
                  onSelect: () => {
                    if (onEdit) {
                      onEdit(task);
                      return;
                    }
                    setTitle(task.title);
                    setEditingId(task.id);
                  },
                },
                {
                  id: 'duplicate',
                  disabled: readOnly,
                  label: fa ? 'کپی وظیفه' : 'Duplicate task',
                  onSelect: () => onDuplicate(task),
                },
                {
                  id: 'new-dossier',
                  disabled: readOnly,
                  label: fa ? 'پروندهٔ وظیفهٔ جدید' : 'New task dossier',
                  onSelect: () => onDuplicate(task, 'dossier'),
                },
                ...(onDelete
                  ? [
                      {
                        id: 'delete',
                        disabled: readOnly,
                        label: fa ? 'حذف وظیفه' : 'Delete task',
                        onSelect: () => onDelete(task),
                      },
                    ]
                  : []),
                {
                  id: 'dossier',
                  label: fa ? 'پروندهٔ وظیفه' : 'Task dossier',
                  onSelect: () => setDossier((value) => !value),
                },
              ]}
            />
            {onDelete && !readOnly && (
              <Button
                className="sprint-detail-delete"
                variant="ghost"
                size="icon"
                aria-label={fa ? 'حذف وظیفه' : 'Delete task'}
                onClick={() => onDelete(task)}
              >
                <TrashIcon />
              </Button>
            )}
          </div>
        </>
      }
    >
      <div lang={fa ? 'fa' : 'en'} dir={fa ? 'rtl' : 'ltr'}>
        {dossier && (
          <p className="sprint-dossier-eyebrow">
            {fa ? 'پروندهٔ وظیفه' : 'Task dossier'}{' '}
            <span>{fa ? 'چرخهٔ فعال' : 'Active cycle'}</span>
          </p>
        )}
        <div className="sprint-detail-heading-line">
          <bdi className="sprint-detail-key">
            {formatTaskKey(task.cardNumber ?? task.backendId)}
          </bdi>
          {resources && (
            <Button
              variant="outline"
              surface="glass"
              size="sm"
              disabled={readOnly || !onComplete}
              onClick={() => {
                if (onComplete) void onComplete(task.id, !task.isCompleted).catch(() => {});
              }}
            >
              {task.isCompleted
                ? fa
                  ? 'بازگشایی وظیفه'
                  : 'Reopen task'
                : fa
                  ? 'تکمیل وظیفه'
                  : 'Mark complete'}
            </Button>
          )}
        </div>
        {editingId === task.id ? (
          <form
            className="sprint-title-edit"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim()) return;
              void Promise.resolve(update({ title: title.trim() }))
                .then(() => setEditingId(null))
                .catch(() => {});
            }}
          >
            <TextInput
              surface="glass"
              label={fa ? 'عنوان وظیفه' : 'Task title'}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
            <Button type="submit" size="sm" disabled={!title.trim()}>
              {fa ? 'ذخیره' : 'Save title'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
          </form>
        ) : (
          <h2 className="sprint-detail-title">{task.title}</h2>
        )}
        {resources && task.isCompleted && task.completedAt && (
          <p className="sprint-detail-completed">
            {fa ? 'تکمیل‌شده' : 'Completed'} <bdi>{task.completedAt}</bdi>
          </p>
        )}
        <div className="sprint-detail-metadata">
          <div>
            <span>{fa ? 'مسئول' : 'Assignee'}</span>
            {assignmentRoster ? (
              <TaskAssigneesPopover
                roster={assignmentRoster}
                locale={locale}
                assignees={assignees}
                onChange={readOnly ? undefined : (assigneeIds) => update({ assigneeIds })}
              />
            ) : (
              <AssignPopover
                className="sprint-detail-popover"
                label={fa ? 'تغییر مسئول' : 'Change assignee'}
                people={[{ id: '', name: fa ? 'بدون مسئول' : 'Unassigned' }, ...people]}
                onSelect={(person) => {
                  void Promise.resolve(update({ assigneeId: person.id })).catch(() => {});
                }}
                trigger={
                  <Button variant="ghost" surface="glass" size="sm" disabled={readOnly}>
                    <Avatar
                      aria-hidden="true"
                      className="sprint-detail-assignee-avatar"
                      name={assignee?.name ?? '?'}
                      size="sm"
                    />
                    <span className="sprint-detail-control-label">
                      {assignees.map((person) => person.name).join(', ') ||
                        (fa ? 'بدون مسئول' : 'Unassigned')}
                    </span>
                  </Button>
                }
              />
            )}
          </div>
          <div>
            <span>{fa ? 'چرخه' : 'Cycle'}</span>
            <strong>
              <SprintIcon />
              <span>
                {cycleNumber === undefined || cycleNumber === null
                  ? '—'
                  : `${fa ? 'اسپرینت' : 'Sprint'} ${cycleNumber}`}
              </span>
            </strong>
          </div>
          <SelectField
            disabled={readOnly}
            label={fa ? 'وضعیت' : 'Status'}
            surface="glass"
            containerClassName="sprint-detail-status"
            controlClassName="sprint-detail-status-control"
            valueClassName="sprint-detail-status-value"
            className="sprint-detail-status-button"
            value={task.columnId}
            options={columns.map((column) => ({ value: column.id, label: column.name }))}
            onValueChange={(columnId) => {
              void Promise.resolve(update({ columnId })).catch(() => {});
            }}
          />
          <div className="sprint-detail-due">
            <span>{fa ? 'مهلت' : 'Due date'}</span>
            <TaskDueDateField
              key={task.id}
              value={task.dueDate}
              locale={locale}
              readOnly={readOnly}
              onChange={(dueDate) => update({ dueDate })}
            />
          </div>
        </div>
        {dossier && (
          <div className="sprint-dossier-fields">
            <SelectField
              disabled={readOnly}
              label={fa ? 'اولویت' : 'Priority'}
              containerClassName="sprint-detail-priority"
              controlClassName="sprint-detail-priority-control"
              valueClassName="sprint-detail-priority-value"
              surface="glass"
              value={task.priority}
              options={taskPriorities.map((item) => ({
                ...item,
                label: taskPriorityConfig[item.value][locale],
              }))}
              onValueChange={(value) => {
                const priority = taskPriorities.find((item) => item.value === value);
                if (priority)
                  void Promise.resolve(update({ priority: priority.value })).catch(() => {});
              }}
            />
            <div>
              <span>{fa ? 'امتیاز' : 'Estimate allocation'}</span>
              <strong>
                {task.points ?? '—'} {fa ? 'امتیاز' : 'SP'}
              </strong>
            </div>
            <div className="sprint-dossier-tags">
              {(
                task.labels?.map((label) => label.name) ?? (task.category ? [task.category] : [])
              ).map((category) => (
                <Badge key={category}>{category}</Badge>
              ))}
            </div>
          </div>
        )}
        {readOnly && !resources && (
          <p role="status">
            {fa
              ? 'ویرایش وظیفه، زیرکار و دیدگاه هنوز در API پشتیبانی نمی‌شود.'
              : 'Task edits, checklists and comments are unavailable in the API.'}
          </p>
        )}
        <div className="sprint-detail-sections">
          {readOnly ? (
            <section className="sprint-task-description">
              <h3>{fa ? 'توضیحات' : 'Description'}</h3>
              <p className="sprint-description-copy" dir="auto">
                {task.description || (fa ? 'توضیحی اضافه نشده است.' : 'No description added yet.')}
              </p>
            </section>
          ) : (
            <TaskDescription
              surface="glass"
              task={task}
              locale={locale}
              dossier={dossier}
              onSave={(id, description) => onUpdate(id, { description })}
              drafts={descriptionDrafts}
              onDraftsChange={setDescriptionDrafts}
            />
          )}
          {checklist ? (
            <div className="sprint-detail-checklist">{checklist}</div>
          ) : (
            !readOnly &&
            !resources && (
              <div className="sprint-detail-checklist">
                <Checklist
                  surface="glass"
                  key={task.id}
                  title={fa ? 'چک‌لیست' : 'Checklist'}
                  items={task.checklist}
                  formatProgress={(completed, total) =>
                    formatChecklistCompletion(locale, completed, total)
                  }
                  addPlaceholder={fa ? 'افزودن زیرکار…' : 'Add checklist item…'}
                  onToggle={(id, completed) =>
                    update({
                      checklist: task.checklist.map((item) =>
                        item.id === id ? { ...item, completed } : item,
                      ),
                    })
                  }
                  onAdd={(label) =>
                    update({
                      checklist: [
                        ...task.checklist,
                        { id: crypto.randomUUID(), label, completed: false },
                      ],
                    })
                  }
                  {...(fa
                    ? {
                        labels: {
                          empty: 'زیرکاری وجود ندارد.',
                          add: 'افزودن',
                          newItem: 'زیرکار جدید',
                          completed: 'تکمیل‌شده',
                        },
                      }
                    : {})}
                />
              </div>
            )
          )}
        </div>
        {!readOnly && !resources && (
          <TaskActivity
            surface="glass"
            task={task}
            locale={locale}
            onComment={onComment}
            draft={commentDrafts[task.id] ?? ''}
            onDraftChange={(value) =>
              setCommentDrafts((current) => ({ ...current, [task.id]: value }))
            }
          />
        )}
        {resources}
      </div>
    </SidePanel>
  );
}
