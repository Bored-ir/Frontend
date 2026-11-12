import { useEffect, useRef, useState } from 'react';
import { SidePanel } from '../../../shared/ui/overlays/SidePanel';
import { AssignPopover } from '../../../shared/ui/overlays/Popover';
import { DatePickerPopover } from '../../../shared/ui/overlays/DatePickerPopover';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { Checklist } from '../../../shared/ui/compositions/Checklist';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Badge, PriorityChip } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField, TextInput } from '../../../shared/ui/primitives/Input';
import { CalendarIcon, ExpandIcon, MoreIcon } from '../../../shared/ui/primitives/icons';
import { dateOnly, formatTaskDate, taskDate, taskPriorities } from '../lib/task-form';
import type { SprintTask, TaskColumnOption, TaskInput, TaskPerson } from '../types/task-types';
import { TaskActivity } from './TaskActivity';
import { TaskDescription } from './TaskDescription';
import './task-details.css';

type Props = {
  task: SprintTask | null;
  open: boolean;
  columns: TaskColumnOption[];
  people: TaskPerson[];
  locale: 'en' | 'fa';
  onClose: () => void;
  onUpdate: (id: string, changes: Partial<TaskInput>) => void;
  onComment: (id: string, body: string) => void;
  onDuplicate: (task: SprintTask, presentation?: 'sprint' | 'dossier') => void;
};

export function TaskDetailsPanel({
  task,
  open,
  columns,
  people,
  locale,
  onClose,
  onUpdate,
  onComment,
  onDuplicate,
}: Props) {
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
  const assignee = people.find((person) => person.id === task.assigneeId);
  const update = (changes: Partial<TaskInput>) => onUpdate(task.id, changes);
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
            {task.categories.slice(0, 1).map((category) => (
              <Badge key={category} tone="primary">
                {category}
              </Badge>
            ))}
            <PriorityChip
              priority={task.priority}
              label={
                fa
                  ? { urgent: 'فوری', high: 'زیاد', medium: 'متوسط', low: 'کم' }[task.priority]
                  : `${task.priority.charAt(0).toUpperCase()}${task.priority.slice(1)} Priority`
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
                  label: fa ? 'ویرایش عنوان' : 'Edit title',
                  onSelect: () => {
                    setTitle(task.title);
                    setEditingId(task.id);
                  },
                },
                {
                  id: 'duplicate',
                  label: fa ? 'کپی وظیفه' : 'Duplicate task',
                  onSelect: () => onDuplicate(task),
                },
                {
                  id: 'new-dossier',
                  label: fa ? 'پروندهٔ وظیفهٔ جدید' : 'New task dossier',
                  onSelect: () => onDuplicate(task, 'dossier'),
                },
                {
                  id: 'dossier',
                  label: fa ? 'پروندهٔ وظیفه' : 'Task dossier',
                  onSelect: () => setDossier((value) => !value),
                },
              ]}
            />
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
        <bdi className="sprint-detail-key">{task.key}</bdi>
        {editingId === task.id ? (
          <form
            className="sprint-title-edit"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim()) return;
              update({ title: title.trim() });
              setEditingId(null);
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
        <div className="sprint-detail-metadata">
          <div>
            <span>{fa ? 'مسئول' : 'Assignee'}</span>
            <AssignPopover
              className="sprint-detail-popover"
              label={fa ? 'تغییر مسئول' : 'Change assignee'}
              people={[{ id: '', name: fa ? 'بدون مسئول' : 'Unassigned' }, ...people]}
              onSelect={(person) => update({ assigneeId: person.id })}
              trigger={
                <Button variant="ghost" surface="glass" size="sm">
                  <Avatar
                    aria-hidden="true"
                    className="sprint-detail-assignee-avatar"
                    name={assignee?.name ?? '?'}
                    size="sm"
                  />
                  <span className="sprint-detail-control-label">
                    {assignee?.name ?? (fa ? 'بدون مسئول' : 'Unassigned')}
                  </span>
                </Button>
              }
            />
          </div>
          <div>
            <span>{fa ? 'چرخه' : 'Cycle'}</span>
            <strong>
              <i className="sprint-status-dot tone-peach" />
              {fa ? 'اسپرینت ۰۹' : 'Sprint 09'}
            </strong>
          </div>
          <SelectField
            label={fa ? 'وضعیت' : 'Status'}
            surface="glass"
            containerClassName="sprint-detail-status"
            controlClassName="sprint-detail-status-control"
            valueClassName="sprint-detail-status-value"
            className="sprint-detail-status-button"
            value={task.columnId}
            options={columns.map((column) => ({ value: column.id, label: column.name }))}
            onValueChange={(columnId) => update({ columnId })}
          />
          <div className="sprint-detail-due">
            <span>{fa ? 'مهلت' : 'Due date'}</span>
            <DatePickerPopover
              className="sprint-detail-popover"
              value={taskDate(task.dueDate)}
              label={fa ? 'تغییر مهلت' : 'Change due date'}
              locale={fa ? 'fa-IR' : 'en-US'}
              onChange={(value) => update({ dueDate: dateOnly(value) })}
              trigger={
                <Button variant="ghost" surface="glass" size="sm">
                  <CalendarIcon />
                  <span className="sprint-detail-control-label">
                    {formatTaskDate(task.dueDate, fa ? 'fa-IR' : 'en-US') ||
                      (fa ? 'بدون تاریخ' : 'No date')}
                  </span>
                </Button>
              }
            />
          </div>
        </div>
        {dossier && (
          <div className="sprint-dossier-fields">
            <SelectField
              label={fa ? 'اولویت' : 'Priority'}
              containerClassName="sprint-detail-priority"
              controlClassName="sprint-detail-priority-control"
              valueClassName="sprint-detail-priority-value"
              surface="glass"
              value={task.priority}
              options={taskPriorities}
              onValueChange={(value) => {
                const priority = taskPriorities.find((item) => item.value === value);
                if (priority) update({ priority: priority.value });
              }}
            />
            <div>
              <span>{fa ? 'امتیاز' : 'Estimate allocation'}</span>
              <strong>
                {task.points ?? '—'} {fa ? 'امتیاز' : 'SP'}
              </strong>
            </div>
            <div className="sprint-dossier-tags">
              {task.categories.map((category) => (
                <Badge key={category}>{category}</Badge>
              ))}
            </div>
          </div>
        )}
        <TaskDescription
          surface="glass"
          task={task}
          locale={locale}
          dossier={dossier}
          onSave={(id, description) => onUpdate(id, { description })}
          drafts={descriptionDrafts}
          onDraftsChange={setDescriptionDrafts}
        />
        <div className="sprint-detail-checklist">
          <Checklist
            surface="glass"
            key={task.id}
            title={fa ? 'چک‌لیست' : 'Checklist'}
            items={task.checklist}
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
      </div>
    </SidePanel>
  );
}
