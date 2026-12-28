import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField, TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { TaskAssigneesPopover } from '../../tasks/components/TaskAssigneesPopover';
import { TaskDueDateField } from '../../tasks/components/TaskDueDateField';
import type { TaskAssignmentRoster } from '../../tasks/types/task-types';
import type { BoardMemberDto } from '../../boards/api/board-schemas';
import type { ImportedCard, ImportedCardPatch } from '../api/csv-to-card-schemas';
import './csv-to-card.css';

type Label = { id: number; name: string; color?: string | null | undefined };
type EditImportedCardModalProps = {
  card: ImportedCard | null;
  labels: Label[];
  stagingLabels?: string[];
  members: BoardMemberDto[];
  memberStatus: TaskAssignmentRoster['status'];
  onRetryMembers: () => void;
  locale: 'en' | 'fa';
  busy: boolean;
  error: string;
  onClose: () => void;
  onSave: (changes: ImportedCardPatch) => void;
};

export function EditImportedCardModal(props: EditImportedCardModalProps) {
  if (!props.card) return null;
  return <ImportedCardEditor key={props.card.id} {...props} card={props.card} />;
}

function splitLabelNames(value: string) {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function ImportedCardEditor({
  card,
  labels,
  stagingLabels = [],
  members,
  memberStatus,
  onRetryMembers,
  locale,
  busy,
  error,
  onClose,
  onSave,
}: Omit<EditImportedCardModalProps, 'card'> & { card: ImportedCard }) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [priority, setPriority] = useState(card.priority);
  const [points, setPoints] = useState(card.story_point === null ? '' : String(card.story_point));
  const [dueDate, setDueDate] = useState(card.due_date ?? '');
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const checklistRef = useRef<HTMLTextAreaElement>(null);
  const [labelIds, setLabelIds] = useState(
    card.labels.flatMap((label) => (label.id === null ? [] : [String(label.id)])),
  );
  const [labelNames, setLabelNames] = useState(() => {
    const resolvedNames = new Set(
      card.labels.filter((label) => label.id !== null).map((label) => label.name.toLowerCase()),
    );
    return card.label_names.filter((name) => !resolvedNames.has(name.toLowerCase())).join(', ');
  });
  const [addingLabel, setAddingLabel] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [assigneeIds, setAssigneeIds] = useState(card.assignees.map((person) => String(person.id)));
  const [checklist, setChecklist] = useState(card.checklist_items.join('\n'));
  const fa = locale === 'fa';
  const availableStagingLabels = [
    ...new Map(
      [...stagingLabels, ...card.label_names]
        .map((name) => name.trim())
        .filter(Boolean)
        .map((name) => [name.toLocaleLowerCase(), name] as const),
    ).values(),
  ];
  useEffect(() => {
    for (const textarea of [descriptionRef.current, checklistRef.current]) {
      if (!textarea) continue;
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [description, checklist]);
  function addLabel() {
    const name = newLabel.trim();
    if (!name) {
      setNewLabel('');
      setAddingLabel(false);
      return;
    }
    const normalizedName = name.toLocaleLowerCase();
    const existingLabel =
      labels.find((label) => label.name.toLocaleLowerCase() === normalizedName) ??
      card.labels.find(
        (label) => label.id !== null && label.name.toLocaleLowerCase() === normalizedName,
      );
    if (existingLabel?.id !== undefined && existingLabel.id !== null) {
      const id = String(existingLabel.id);
      setLabelIds((current) => (current.includes(id) ? current : [...current, id]));
    } else if (
      !splitLabelNames(labelNames).some((entry) => entry.toLocaleLowerCase() === normalizedName)
    ) {
      setLabelNames((current) => [...splitLabelNames(current), name].join(', '));
    }
    setNewLabel('');
    setAddingLabel(false);
  }
  function save() {
    const changes: ImportedCardPatch = {};
    if (title !== card.title) changes.title = title;
    if (description !== card.description) changes.description = description;
    if (priority !== card.priority) changes.priority = priority as ImportedCardPatch['priority'];
    const storyPoint = points.trim() ? Number(points) : null;
    if (storyPoint !== card.story_point) changes.story_point = storyPoint;
    const nextDate = dueDate || null;
    if (nextDate !== card.due_date) changes.due_date = nextDate;
    const oldLabelIds = card.labels.flatMap((label) => (label.id === null ? [] : [label.id]));
    const nextLabelIds = labelIds.map(Number);
    if (JSON.stringify(nextLabelIds) !== JSON.stringify(oldLabelIds))
      changes.label_ids = nextLabelIds;
    const nextNames = splitLabelNames(labelNames);
    const oldNewNames = card.label_names.filter(
      (name) =>
        !card.labels.some(
          (label) => label.id !== null && label.name.toLowerCase() === name.toLowerCase(),
        ),
    );
    if (JSON.stringify(nextNames) !== JSON.stringify(oldNewNames)) changes.label_names = nextNames;
    const oldAssignees = card.assignees.map((person) => person.id);
    const nextAssignees = assigneeIds.map(Number);
    if (JSON.stringify(nextAssignees) !== JSON.stringify(oldAssignees))
      changes.assignee_ids = nextAssignees;
    const items = checklist
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
    if (JSON.stringify(items) !== JSON.stringify(card.checklist_items))
      changes.checklist_items = items;
    if (Object.keys(changes).length) onSave(changes);
  }
  return (
    <Modal
      open={Boolean(card)}
      onClose={onClose}
      title={fa ? 'ویرایش کارت واردشده' : 'Edit imported card'}
      size="large"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {fa ? 'لغو' : 'Cancel'}
          </Button>
          <Button onClick={save} disabled={busy || !title.trim()}>
            {fa ? 'ذخیره' : 'Save'}
          </Button>
        </>
      }
    >
      {card && (
        <div className="csv-imported-card-form grid gap-3 sm:grid-cols-2">
          <TextInput
            label={fa ? 'عنوان' : 'Title'}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <SelectField
            label={fa ? 'اولویت' : 'Priority'}
            value={priority}
            options={['high', 'medium', 'low'].map((value) => ({ value, label: value }))}
            onValueChange={(value) => {
              if (value === 'high' || value === 'medium' || value === 'low') setPriority(value);
            }}
          />
          <label className="task-form-control sm:col-span-2">
            <span>{fa ? 'توضیحات' : 'Description'}</span>
            <Textarea
              ref={descriptionRef}
              rows={2}
              containerClassName="w-full max-w-none"
              className="csv-imported-description resize-none overflow-hidden py-2"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <TextInput
            label={fa ? 'امتیاز' : 'Story points'}
            type="number"
            min="1"
            value={points}
            onChange={(event) => setPoints(event.target.value)}
          />
          <div className="task-form-control">
            <span>{fa ? 'تاریخ سررسید' : 'Due date'}</span>
            <TaskDueDateField
              value={dueDate || null}
              locale={locale}
              surface="solid"
              triggerClassName="h-field w-full justify-start border-border !bg-bg text-text hover:!bg-bg active:!bg-bg focus-visible:border-primary"
              onChange={(value) => setDueDate(value ?? '')}
            />
          </div>
          <div className="task-form-control sm:col-span-2">
            <span>{fa ? 'برچسب‌ها' : 'Labels'}</span>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {labels.map((label) => {
                const id = String(label.id);
                const checked = labelIds.includes(id);
                return (
                  <button
                    key={label.id}
                    type="button"
                    className="task-form-label-option csv-imported-label-chip"
                    aria-pressed={checked}
                    onClick={() =>
                      setLabelIds((current) =>
                        checked ? current.filter((entry) => entry !== id) : [...current, id],
                      )
                    }
                  >
                    {label.name}
                  </button>
                );
              })}
              {availableStagingLabels
                .filter(
                  (name) =>
                    !labels.some(
                      (label) => label.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
                    ),
                )
                .map((name) => {
                  const checked = splitLabelNames(labelNames).some(
                    (entry) => entry.toLocaleLowerCase() === name.toLocaleLowerCase(),
                  );
                  return (
                    <button
                      key={name.toLocaleLowerCase()}
                      type="button"
                      className="task-form-label-option csv-imported-label-chip"
                      aria-pressed={checked}
                      onClick={() =>
                        setLabelNames((current) => {
                          const names = splitLabelNames(current);
                          return (
                            checked
                              ? names.filter(
                                  (entry) => entry.toLocaleLowerCase() !== name.toLocaleLowerCase(),
                                )
                              : [...names, name]
                          ).join(', ');
                        })
                      }
                    >
                      {name}
                    </button>
                  );
                })}
              {splitLabelNames(labelNames)
                .filter(
                  (name) =>
                    !availableStagingLabels.some(
                      (stagingLabel) =>
                        stagingLabel.toLocaleLowerCase() === name.toLocaleLowerCase(),
                    ),
                )
                .map((name) => (
                  <button
                    key={name.toLocaleLowerCase()}
                    type="button"
                    className="task-form-label-option csv-imported-label-chip"
                    aria-pressed="true"
                    onClick={() =>
                      setLabelNames((current) =>
                        splitLabelNames(current)
                          .filter((entry) => entry.toLocaleLowerCase() !== name.toLocaleLowerCase())
                          .join(', '),
                      )
                    }
                  >
                    {name}
                  </button>
                ))}
              {addingLabel ? (
                <TextInput
                  aria-label={fa ? 'نام برچسب جدید' : 'New label name'}
                  autoFocus
                  value={newLabel}
                  onChange={(event) => setNewLabel(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addLabel();
                    }
                    if (event.key === 'Escape') {
                      setNewLabel('');
                      setAddingLabel(false);
                    }
                  }}
                  onBlur={addLabel}
                  className="min-w-32 flex-1"
                  containerClassName="csv-imported-label-input"
                />
              ) : (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="csv-imported-label-add"
                  aria-label={fa ? 'افزودن برچسب' : 'Add label'}
                  onClick={() => setAddingLabel(true)}
                >
                  +
                </Button>
              )}
            </div>
          </div>
          <div className="task-form-control">
            <span>{fa ? 'مسئولان' : 'Assignees'}</span>
            <TaskAssigneesPopover
              locale={locale}
              surface="solid"
              showAvatar={false}
              wrapNames
              triggerClassName="!h-auto !min-h-field w-full justify-start border-border !bg-bg text-text hover:!bg-bg active:!bg-bg focus-visible:border-primary"
              panelClassName="csv-imported-assignees-panel"
              roster={{
                members: members.map((member) => ({
                  id: String(member.member_id),
                  name: member.display_name,
                  role: member.role,
                })),
                status: memberStatus,
                onRetry: onRetryMembers,
              }}
              assignees={assigneeIds.map((id) => ({
                id,
                name:
                  members.find((member) => String(member.member_id) === id)?.display_name ??
                  card.assignees.find((person) => String(person.id) === id)?.display_name ??
                  `#${id}`,
              }))}
              onChange={setAssigneeIds}
            />
          </div>
          <label className="task-form-control">
            <span>{fa ? 'موارد چک‌لیست' : 'Checklist items'}</span>
            <Textarea
              ref={checklistRef}
              rows={Math.max(2, card.checklist_items.length)}
              className="!min-h-field resize-none overflow-hidden py-2"
              value={checklist}
              onChange={(event) => setChecklist(event.target.value)}
            />
          </label>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger-foreground">
          {error}
        </p>
      )}
    </Modal>
  );
}
