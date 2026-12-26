import { TaskAssigneesPopover } from './TaskAssigneesPopover';
import { TaskDueDateField } from './TaskDueDateField';
import { taskPriorityConfig } from '../../../shared/lib/task-priority';
import { AssignPopover } from '../../../shared/ui/overlays/Popover';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';

import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Button } from '../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { SelectField, Textarea, TextInput } from '../../../shared/ui/primitives/Input';
import { CheckIcon, PlusIcon, XIcon } from '../../../shared/ui/primitives/icons';
import type { UiSurface } from '../../../shared/ui/glass';
import { hexToLabelColor, labelColorStyles } from '../lib/label-colors';
import { taskCategories, taskPriorities, type TaskDraft, type TaskErrors } from '../lib/task-form';
import type { TaskPerson, TaskAssignmentRoster as Roster } from '../types/task-types';

type Props = {
  apiOptions?:
    | {
        labels: Array<{ id: number; name: string; color?: string | null | undefined }>;
        roster: Roster;
      }
    | undefined;
  draft: TaskDraft;
  onChange: (draft: TaskDraft) => void;
  errors: TaskErrors;
  people: TaskPerson[];
  disabled: boolean;
  locale: 'en' | 'fa';
  surface: UiSurface;
};

export function TaskCreateFields({
  apiOptions,
  draft,
  onChange,
  errors,
  people,
  disabled,
  locale,
  surface,
}: Props) {
  const fa = locale === 'fa';
  const assignee = people.find((person) => person.id === draft.assigneeId);
  const visibleCategories = [
    ...taskCategories.slice(0, 3),
    ...(draft.category && !taskCategories.slice(0, 3).includes(draft.category)
      ? [draft.category]
      : []),
  ];
  return (
    <>
      <SelectField
        label={fa ? 'اولویت' : 'Priority'}
        value={draft.priority}
        disabled={disabled}
        surface={surface}
        options={taskPriorities
          .filter((item) => !apiOptions || ['high', 'medium', 'low'].includes(item.value))
          .map((item) => ({
            ...item,
            label: taskPriorityConfig[item.value][locale],
          }))}
        onValueChange={(value) => {
          const priority = taskPriorities.find((item) => item.value === value);
          if (priority) onChange({ ...draft, priority: priority.value });
        }}
      />
      {apiOptions ? (
        <div className="task-form-control">
          <span>{fa ? 'مسئول‌ها' : 'Assignees'}</span>
          <TaskAssigneesPopover
            roster={apiOptions.roster}
            locale={locale}
            disabled={disabled}
            surface={surface}
            assignees={(draft.assigneeIds ?? [draft.assigneeId]).filter(Boolean).map((id) => {
              const member =
                apiOptions.roster.members.find((entry) => entry.id === id) ??
                people.find((person) => person.id === id);
              return {
                ...(member ?? {}),
                id,
                name: member?.name ?? `#${id}`,
              };
            })}
            onChange={(ids) => onChange({ ...draft, assigneeId: ids[0] ?? '', assigneeIds: ids })}
          />
        </div>
      ) : (
        <div className="task-form-control">
          <span>{fa ? 'مسئول' : 'Assignee'}</span>
          <AssignPopover
            label={fa ? 'انتخاب مسئول' : 'Assign task'}
            people={people}
            onSelect={(person) => onChange({ ...draft, assigneeId: person.id })}
            trigger={
              <Button variant="outline" surface={surface} disabled={disabled}>
                <Avatar name={assignee?.name ?? '?'} size="sm" />
                {assignee?.name ?? (fa ? 'بدون مسئول' : 'Unassigned')}
              </Button>
            }
          />
        </div>
      )}
      <div className="task-form-control">
        <span>{fa ? 'مهلت' : 'Due date'}</span>
        <TaskDueDateField
          value={draft.dueDate}
          readOnly={disabled}
          locale={locale}
          surface={surface}
          onChange={(dueDate) => onChange({ ...draft, dueDate })}
        />
      </div>
      {!apiOptions && (
        <fieldset className="task-form-categories" disabled={disabled}>
          <legend>{fa ? 'دسته‌بندی' : 'Domain / category'}</legend>
          <div>
            {visibleCategories.map((category) => (
              <Button
                key={category}
                size="sm"
                variant="ghost"
                surface={surface}
                aria-pressed={draft.category === category}
                onClick={() =>
                  onChange({
                    ...draft,
                    category: draft.category === category ? '' : category,
                  })
                }
              >
                {category}
              </Button>
            ))}
            <DropdownMenu
              label={fa ? 'دسته‌های بیشتر' : 'More categories'}
              trigger={
                <Button variant="ghost" size="sm" disabled={disabled}>
                  {fa ? 'بیشتر…' : 'More…'}
                </Button>
              }
              items={taskCategories
                .filter((category) => !visibleCategories.includes(category))
                .map((category) => ({
                  id: category,
                  label: category,
                  onSelect: () => onChange({ ...draft, category }),
                }))}
            />
          </div>
        </fieldset>
      )}
      {apiOptions && (
        <fieldset className="task-form-labels" disabled={disabled}>
          <legend>{fa ? 'برچسب‌ها' : 'Labels'}</legend>
          <div className="task-form-labels-list">
            {apiOptions.labels.length === 0 ? (
              <p className="task-form-labels-empty">
                {fa ? 'برچسبی تعریف نشده است.' : 'No labels yet.'}
              </p>
            ) : (
              apiOptions.labels.map((label) => {
                const id = String(label.id);
                const selected = (draft.labelIds ?? []).includes(id);
                const color = hexToLabelColor(label.color);
                return (
                  <button
                    key={label.id}
                    type="button"
                    className="task-form-label-option"
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...draft,
                        labelIds: selected
                          ? (draft.labelIds ?? []).filter((item) => item !== id)
                          : [...(draft.labelIds ?? []), id],
                      })
                    }
                  >
                    <span
                      className="task-form-label-chip"
                      style={{ backgroundColor: labelColorStyles[color].fill }}
                    >
                      {label.name.trim() || labelColorStyles[color].label}
                    </span>
                    {selected ? <CheckIcon className="task-form-label-check" /> : null}
                  </button>
                );
              })
            )}
          </div>
        </fieldset>
      )}
      <div className="task-form-points">
        <TextInput
          label={fa ? 'برآورد / امتیاز' : 'Estimate / points'}
          name="points"
          inputMode="numeric"
          value={draft.points}
          disabled={disabled}
          surface={surface}
          placeholder={fa ? 'اختیاری' : 'Optional'}
          {...(errors.points ? { error: errors.points } : {})}
          onChange={(event) => onChange({ ...draft, points: event.target.value })}
        />
        <div className="task-point-options">
          {[1, 2, 3, 5, 8].map((points) => (
            <Button
              key={points}
              size="sm"
              variant="ghost"
              disabled={disabled}
              aria-pressed={draft.points === String(points)}
              onClick={() => onChange({ ...draft, points: String(points) })}
            >
              {points}
            </Button>
          ))}
        </div>
      </div>
      <Textarea
        label={fa ? 'توضیحات' : 'Description'}
        name="description"
        value={draft.description}
        rows={3}
        disabled={disabled}
        surface={surface}
        placeholder={
          fa
            ? 'زمینه، جزئیات فنی و معیار پذیرش…'
            : 'Add context, technical details, or acceptance criteria…'
        }
        containerClassName="task-form-full"
        onChange={(event) => onChange({ ...draft, description: event.target.value })}
      />
      {!apiOptions && (
        <fieldset
          className="task-form-subtasks task-form-full"
          disabled={disabled}
          aria-invalid={errors.checklist ? true : undefined}
          aria-describedby={errors.checklist ? 'task-checklist-error' : undefined}
        >
          <legend>
            {fa ? 'زیرکارهای اختیاری' : 'Subtasks (optional)'}{' '}
            <span>({draft.checklist.length})</span>
          </legend>
          <Button
            variant="ghost"
            size="sm"
            className="task-subtask-add"
            onClick={() =>
              onChange({
                ...draft,
                checklist: [
                  ...draft.checklist,
                  { id: crypto.randomUUID(), label: '', completed: false },
                ],
              })
            }
          >
            <PlusIcon />
            {fa ? 'افزودن زیرکار' : 'Add subtask'}
          </Button>
          {!draft.checklist.length && (
            <p className="task-subtasks-empty">
              {fa
                ? 'گام‌های اختیاری در چک‌لیست همین کارت نمایش داده می‌شوند.'
                : 'Optional checklist steps shown inside this card.'}
            </p>
          )}
          {draft.checklist.map((item, index) => (
            <div key={item.id} className="task-subtask-row">
              <Checkbox
                label={fa ? `تکمیل زیرکار ${index + 1}` : `Complete subtask ${index + 1}`}
                hideLabel
                checked={item.completed}
                onChange={(event) =>
                  onChange({
                    ...draft,
                    checklist: draft.checklist.map((value) =>
                      value.id === item.id ? { ...value, completed: event.target.checked } : value,
                    ),
                  })
                }
              />
              <TextInput
                aria-label={fa ? `عنوان زیرکار ${index + 1}` : `Subtask ${index + 1} title`}
                value={item.label}
                placeholder={fa ? 'عنوان زیرکار' : 'Subtask title'}
                surface={surface}
                {...(errors.checklist && !item.label.trim()
                  ? { error: fa ? 'عنوان لازم است.' : 'A title is required.' }
                  : {})}
                onChange={(event) =>
                  onChange({
                    ...draft,
                    checklist: draft.checklist.map((value) =>
                      value.id === item.id ? { ...value, label: event.target.value } : value,
                    ),
                  })
                }
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={fa ? `حذف زیرکار ${index + 1}` : `Remove subtask ${index + 1}`}
                onClick={() =>
                  onChange({
                    ...draft,
                    checklist: draft.checklist.filter((value) => value.id !== item.id),
                  })
                }
              >
                <XIcon />
              </Button>
            </div>
          ))}
          {errors.checklist && (
            <p id="task-checklist-error" className="task-field-error">
              {errors.checklist}
            </p>
          )}
        </fieldset>
      )}
      {apiOptions && (
        <p className="task-form-full task-form-note">
          {fa
            ? 'پس از ایجاد وظیفه، چک‌لیست را در جزئیات اضافه کنید.'
            : 'Add checklist items in task details after creating the task.'}
        </p>
      )}
    </>
  );
}
