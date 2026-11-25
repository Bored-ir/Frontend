import { TaskAssigneesPopover } from './TaskAssigneesPopover';
import { TaskDueDateField } from './TaskDueDateField';
import { taskPriorityConfig } from '../../../shared/lib/task-priority';
import { formatTaskKey } from '../lib/task-key';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SidePanel } from '../../../shared/ui/overlays/SidePanel';
import { AssignPopover } from '../../../shared/ui/overlays/Popover';

import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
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
  labels: TaskLabel[];
  locale: 'en' | 'fa';
  onClose: () => void;
  onUpdate: (id: string, changes: Partial<TaskInput>) => void | Promise<void>;
  onComment: (id: string, body: string) => void | Promise<void>;
  readOnly?: boolean;
  sprintNumber?: number | undefined;
  features?: CardDetailsFeatures;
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
  labels,
  locale,
  onClose,
  onUpdate,
  onComment,
  onEditComment,
  onDeleteComment,
  onLabelsChange,
  onDuplicate,
  readOnly = false,
  sprintNumber,
}: TaskDetailsPanelProps) {
  const [dossier, setDossier] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [descriptionDrafts, setDescriptionDrafts] = useState<Record<string, string>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [section, setSection] = useState<'dates' | 'checklist' | 'attachment' | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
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

  function toggleComplete(next: boolean) {
    const completeColumn = columns.find((column) => /done|تمام/i.test(column.name));
    const fallback = columns[0];
    update({
      completed: next,
      ...(next && completeColumn
        ? { columnId: completeColumn.id }
        : !next && fallback
          ? {
              columnId:
                current.columnId === completeColumn?.id ? fallback.id : current.columnId,
            }
          : {}),
    });
  }

  function addAttachmentFiles(files: FileList | File[]) {
    const created = [...files].map(createAttachmentFromFile);
    update({ attachments: [...current.attachments, ...created] });
    return created;
  }

  return (
    <CardDetailsShell
      open={open}
      title={fa ? 'جزئیات کارت' : 'Card details'}
      onClose={onClose}
      closeLabel={fa ? 'بستن جزئیات کارت' : 'Close card details'}
      lang={fa ? 'fa' : 'en'}
      dir={fa ? 'rtl' : 'ltr'}
      cover={
        cover?.isImage ? (
          <div className="card-details-cover">
            <img src={cover.url} alt="" />
            {!readOnly && (
              <div className="card-details-cover-actions">
                <Button size="sm" variant="secondary" onClick={() => coverInputRef.current?.click()}>
                  {fa ? 'تغییر کاور' : 'Change cover'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => update({ coverAttachmentId: null })}>
                  {fa ? 'حذف کاور' : 'Remove cover'}
                </Button>
              </div>
            )}
          </div>
        ) : null
      }
      headerActions={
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
              label={fa ? 'گزینه‌های کارت' : 'Card actions'}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'گزینه‌های کارت' : 'Card actions'}
                >
                  <MoreIcon />
                </Button>
              }
              items={[
                {
                  id: 'copy',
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
                  id: 'archive',
                  disabled: readOnly,
                  label: fa ? 'بایگانی' : 'Archive',
                  onSelect: () => toggleComplete(true),
                },
                {
                  id: 'edit-title',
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
            className="flex min-w-0 flex-1 flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim()) return;
              void Promise.resolve(update({ title: title.trim() }))
                .then(() => setEditingId(null))
                .catch(() => {});
            }}
          >
            <TextInput
              aria-label={fa ? 'عنوان کارت' : 'Card title'}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              containerClassName="min-w-0 flex-1"
              className="card-details-title-input"
            />
            <Button type="submit" size="sm" disabled={!title.trim()}>
              {fa ? 'ذخیره' : 'Save'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingTitle(false)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
          </form>
        ) : (
          <button
            type="button"
            className="card-details-title-btn"
            disabled={readOnly}
            onClick={() => {
              if (readOnly) return;
              setTitle(current.title);
              setEditingTitle(true);
            }}
          >
            {current.title}
          </button>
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
              readOnly={readOnly}
              allowColors={allowLabelColors}
              onSelectedChange={(labelIds) => update({ labelIds })}
              onLabelsChange={(next) => onLabelsChange?.(next)}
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
                  setSection(null);
                }}
              />
            )}
          </div>
          <fieldset disabled={readOnly} className="contents">
            <section className="card-details-section">
              <header>
                <h3>{fa ? 'توضیحات' : 'Description'}</h3>
                {!editingDescription && !readOnly && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setDescriptionDrafts((value) => ({
                        ...value,
                        [current.id]: current.description,
                      }))
                    }
                  >
                    {fa ? 'ویرایش' : 'Edit'}
                  </Button>
                )}
              </header>
              {editingDescription ? (
                <MarkdownRichEditor
                  value={descriptionDraft}
                  onChange={(value) =>
                    setDescriptionDrafts((drafts) => ({ ...drafts, [current.id]: value }))
                  }
                  toolbar="full"
                  locale={locale}
                  showActions
                  onSave={() => {
                    update({ description: descriptionDraft });
                    setDescriptionDrafts((drafts) => {
                      const next = { ...drafts };
                      delete next[current.id];
                      return next;
                    });
                  }}
                  onCancel={() =>
                    setDescriptionDrafts((drafts) => {
                      const next = { ...drafts };
                      delete next[current.id];
                      return next;
                    })
                  }
                  {...(allowAttachments
                    ? {
                        onInsertImage: async (file: File) => {
                          const [created] = addAttachmentFiles([file]);
                          return created?.url ?? '';
                        },
                        onInsertFile: (file: File) => {
                          addAttachmentFiles([file]);
                        },
                      }
                    : {})}
                  ariaLabel={fa ? 'توضیحات کارت' : 'Card description'}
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
    </CardDetailsShell>
  );
}
