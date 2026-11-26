import { useState, type ReactNode } from 'react';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField } from '../../../shared/ui/primitives/Input';
import {
  CalendarIcon,
  ChecklistIcon,
  MoreIcon,
  PaperclipIcon,
  PlusIcon,
} from '../../../shared/ui/primitives/icons';
import {
  asCardTask,
  syncChecklistFields,
  type CardAttachment,
  type CardChecklistGroup,
  type CardLabel,
  type TaskLabelColor,
} from '../lib/card-defaults';
import { createAttachmentFromFile } from '../lib/create-attachment';
import { formatTaskKey } from '../lib/task-key';
import type {
  SprintTask,
  TaskAssignmentRoster,
  TaskColumnOption,
  TaskInput,
  TaskPerson,
} from '../types/task-types';
import { CardActivityFeed } from './card-details/CardActivityFeed';
import { CardAttachments } from './card-details/CardAttachments';
import { CardChecklists } from './card-details/CardChecklists';
import { CardDates } from './card-details/CardDates';
import { CardDetailsShell } from './card-details/CardDetailsShell';
import { CardEstimate } from './card-details/CardEstimate';
import { CardLabels } from './card-details/CardLabels';
import { CardMembers } from './card-details/CardMembers';
import { CardPriority } from './card-details/CardPriority';
import { MarkdownRichEditor } from './editor/MarkdownRichEditor';
import { MarkdownView } from './editor/MarkdownView';

type CardDetailsFeatures = {
  attachments?: boolean;
  labelColors?: boolean;
};

export type TaskDetailsPanelProps = {
  task: SprintTask | null;
  open: boolean;
  columns: TaskColumnOption[];
  people: TaskPerson[];
  labels?: CardLabel[];
  attachments?: CardAttachment[];
  locale: 'en' | 'fa';
  onClose: () => void;
  onUpdate: (id: string, changes: Partial<TaskInput>) => void | Promise<void>;
  onComment: (id: string, body: string) => void | Promise<void>;
  onEditComment?: (taskId: string, commentId: string, body: string) => void | Promise<void>;
  onDeleteComment?: (taskId: string, commentId: string) => void | Promise<void>;
  /** Independent of taskWrites readOnly — members may comment when the API allows it. */
  canComment?: boolean;
  canModerateComments?: boolean;
  accountId?: string | null;
  onLabelsChange?: (labels: CardLabel[]) => void;
  onCreateLabel?: (input: {
    name: string;
    color: TaskLabelColor;
  }) => void | Promise<CardLabel | void>;
  onUpdateLabel?: (input: {
    id: string;
    name: string;
    color: TaskLabelColor;
  }) => void | Promise<void>;
  onDeleteLabel?: (id: string) => void | Promise<void>;
  onUploadAttachments?: (files: File[]) => void | Promise<void>;
  onDeleteAttachment?: (id: string) => void | Promise<void>;
  onCreateChecklist?: (title: string) => void | Promise<void>;
  onRenameChecklist?: (id: string, title: string) => void | Promise<void>;
  onDeleteChecklist?: (id: string) => void | Promise<void>;
  readOnly?: boolean;
  sprintNumber?: number | undefined;
  features?: CardDetailsFeatures;
  status?: ReactNode;
  /** Kept for SprintBoardPage / ApiTaskDetailsPanel compatibility; unused by Card UI. */
  resources?: ReactNode;
  checklist?: ReactNode;
  assignmentRoster?: TaskAssignmentRoster | undefined;
  onComplete?: ((id: string, completed: boolean) => Promise<void>) | undefined;
  onEdit?: (task: SprintTask) => void;
  onDelete?: (task: SprintTask) => void;
  onDuplicate: (task: SprintTask, presentation?: 'sprint' | 'dossier') => void;
};

export function TaskDetailsPanel({
  task,
  open,
  columns,
  people,
  labels,
  attachments: attachmentsProp,
  locale,
  onClose,
  onUpdate,
  onComment,
  onEditComment,
  onDeleteComment,
  canComment,
  canModerateComments = false,
  accountId = null,
  onLabelsChange,
  onCreateLabel,
  onUpdateLabel,
  onDeleteLabel,
  onUploadAttachments,
  onDeleteAttachment,
  onCreateChecklist,
  onRenameChecklist,
  onDeleteChecklist,
  onDuplicate,
  onDelete,
  onComplete,
  readOnly = false,
  sprintNumber,
  features,
  status,
}: TaskDetailsPanelProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState('');
  const [descriptionDrafts, setDescriptionDrafts] = useState<Record<string, string>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [section, setSection] = useState<'dates' | 'checklist' | 'attachment' | null>(null);
  const [localAttachments, setLocalAttachments] = useState<CardAttachment[]>([]);
  const [localChecklists, setLocalChecklists] = useState<CardChecklistGroup[] | null>(null);
  const localScope = open && task ? task.id : null;
  const [scopedLocalState, setScopedLocalState] = useState(localScope);
  if (scopedLocalState !== localScope) {
    setScopedLocalState(localScope);
    setLocalAttachments([]);
    setLocalChecklists(null);
  }
  const fa = locale === 'fa';

  if (!task || !open) return null;
  const current = asCardTask(task);
  const boardLabels = labels?.length ? labels : current.labels;
  const attachments = attachmentsProp ?? localAttachments;
  const checklists = onCreateChecklist
    ? current.checklists
    : (localChecklists ?? current.checklists);
  const descriptionDraft = descriptionDrafts[current.id];
  const editingDescription = descriptionDraft !== undefined;
  const allowAttachments = features?.attachments !== false;
  const allowLabelColors = features?.labelColors !== false;

  const update = (changes: Record<string, unknown>) => {
    if (readOnly) return;
    const checklistChanges = changes as Partial<{
      checklist: typeof current.checklist;
      checklists: typeof current.checklists;
    }>;
    const synced =
      checklistChanges.checklists || checklistChanges.checklist
        ? syncChecklistFields({
            checklist: checklistChanges.checklist ?? current.checklist,
            checklists: checklistChanges.checklists ?? current.checklists,
          })
        : null;
    const memberIds = changes.memberIds as string[] | undefined;
    const patch: Partial<TaskInput> = {
      ...(changes as Partial<TaskInput>),
      ...(synced ? { checklist: synced.checklist } : {}),
      ...(memberIds
        ? {
            assigneeIds: memberIds,
            assigneeId: memberIds[0] ?? '',
          }
        : {}),
    };
    delete (patch as { memberIds?: unknown }).memberIds;
    delete (patch as { checklists?: unknown }).checklists;
    delete (patch as { attachments?: unknown }).attachments;
    delete (patch as { coverAttachmentId?: unknown }).coverAttachmentId;
    delete (patch as { startDate?: unknown }).startDate;
    delete (patch as { completed?: unknown }).completed;
    void onUpdate(current.id, patch);
  };

  function toggleComplete(next: boolean) {
    if (onComplete) {
      void onComplete(current.id, next);
      return;
    }
    const completeColumn = columns.find((column) => /done|تمام/i.test(column.name));
    const fallback = columns[0];
    update({
      ...(next && completeColumn
        ? { columnId: completeColumn.id }
        : !next && fallback
          ? {
              columnId: current.columnId === completeColumn?.id ? fallback.id : current.columnId,
            }
          : {}),
    });
  }

  async function addAttachmentFiles(files: FileList | File[]) {
    const list = [...files];
    if (!list.length) return [];
    if (onUploadAttachments) {
      await onUploadAttachments(list);
      return [];
    }
    const created = list.map(createAttachmentFromFile);
    setLocalAttachments((currentFiles) => [...currentFiles, ...created]);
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
      headerActions={
        <>
          <SelectField
            disabled={readOnly}
            label={fa ? 'وضعیت' : 'Status'}
            containerClassName="card-details-status"
            controlClassName="card-details-status-control"
            value={current.columnId}
            options={columns.map((column) => ({ value: column.id, label: column.name }))}
            onValueChange={(columnId) => update({ columnId })}
          />
          <div className="card-details-topbar-end">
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
                  label: fa ? 'کپی' : 'Copy',
                  onSelect: () => onDuplicate(current),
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
                  label: fa ? 'ویرایش عنوان' : 'Edit title',
                  onSelect: () => {
                    setTitle(current.title);
                    setEditingTitle(true);
                  },
                },
                ...(onDelete
                  ? [
                      {
                        id: 'remove',
                        disabled: readOnly,
                        label: fa ? 'حذف' : 'Remove',
                        onSelect: () => onDelete(current),
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        </>
      }
    >
      <div className="card-details-title-block">
        <Checkbox
          label={fa ? 'تکمیل کارت' : 'Complete card'}
          hideLabel
          checked={current.completed}
          disabled={readOnly}
          onChange={(event) => toggleComplete(event.target.checked)}
        />
        {editingTitle ? (
          <form
            className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim()) return;
              update({ title: title.trim() });
              setEditingTitle(false);
            }}
          >
            <input
              aria-label={fa ? 'عنوان کارت' : 'Card title'}
              className="card-details-title-input"
              value={title}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  setEditingTitle(false);
                }
              }}
            />
            <Button type="submit" size="sm" disabled={!title.trim()}>
              {fa ? 'ذخیره' : 'Save'}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditingTitle(false)}>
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
      </div>
      <p className="card-details-keyline">
        <bdi>{formatTaskKey(current.backendId)}</bdi>
        {sprintNumber !== undefined ? ` · ${fa ? 'اسپرینت' : 'Sprint'} ${sprintNumber}` : ''}
      </p>
      <div className="card-details-columns">
        <div className="card-details-main">
          {status}
          {!readOnly && (
            <div className="card-details-quick">
              <DropdownMenu
                label={fa ? 'افزودن' : 'Add'}
                trigger={
                  <Button variant="outline" size="sm">
                    <PlusIcon />
                    {fa ? 'افزودن' : 'Add'}
                  </Button>
                }
                items={[
                  {
                    id: 'add-dates',
                    label: fa ? 'تاریخ' : 'Dates',
                    onSelect: () => setSection('dates'),
                  },
                  {
                    id: 'add-checklist',
                    label: fa ? 'چک‌لیست' : 'Checklist',
                    onSelect: () => {
                      setSection('checklist');
                      const title = fa ? 'چک‌لیست' : 'Checklist';
                      if (onCreateChecklist) {
                        if (checklists.length === 0) void onCreateChecklist(title);
                        return;
                      }
                      setLocalChecklists([
                        ...checklists,
                        {
                          id: crypto.randomUUID(),
                          title,
                          items: [],
                        },
                      ]);
                    },
                  },
                  ...(allowAttachments
                    ? [
                        {
                          id: 'add-attachment',
                          label: fa ? 'پیوست' : 'Attachment',
                          onSelect: () => setSection('attachment'),
                        },
                      ]
                    : []),
                ]}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSection((value) => (value === 'dates' ? null : 'dates'))}
              >
                <CalendarIcon />
                {fa ? 'تاریخ‌ها' : 'Dates'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSection('checklist');
                  if (checklists.length > 0) return;
                  const title = fa ? 'چک‌لیست' : 'Checklist';
                  if (onCreateChecklist) {
                    void onCreateChecklist(title);
                    return;
                  }
                  setLocalChecklists([
                    {
                      id: crypto.randomUUID(),
                      title,
                      items: [],
                    },
                  ]);
                }}
              >
                <ChecklistIcon />
                {fa ? 'چک‌لیست' : 'Checklist'}
              </Button>
              {allowAttachments ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSection((value) => (value === 'attachment' ? null : 'attachment'))
                  }
                >
                  <PaperclipIcon />
                  {fa ? 'پیوست' : 'Attachment'}
                </Button>
              ) : null}
            </div>
          )}
          <div className="card-details-meta-row">
            <CardMembers
              people={people}
              memberIds={
                current.memberIds.length
                  ? current.memberIds
                  : current.assigneeId
                    ? [current.assigneeId]
                    : []
              }
              locale={locale}
              readOnly={readOnly}
              onChange={(memberIds) => update({ memberIds })}
            />
            <CardLabels
              labels={boardLabels}
              selectedIds={current.labelIds}
              locale={locale}
              readOnly={readOnly}
              allowColors={allowLabelColors}
              onSelectedChange={(labelIds) => update({ labelIds })}
              {...(onLabelsChange ? { onLabelsChange } : {})}
              {...(onCreateLabel ? { onCreateLabel } : {})}
              {...(onUpdateLabel ? { onUpdateLabel } : {})}
              {...(onDeleteLabel ? { onDeleteLabel } : {})}
            />
            <CardPriority
              priority={current.priority}
              locale={locale}
              readOnly={readOnly}
              onChange={(priority) => update({ priority })}
            />
            <CardEstimate
              points={current.points}
              locale={locale}
              readOnly={readOnly}
              onChange={(points) => update({ points })}
            />
            {(section === 'dates' || current.dueDate) && (
              <CardDates
                key={section === 'dates' ? 'dates-editing' : `dates-${current.id}`}
                dueDate={current.dueDate}
                completed={current.completed}
                locale={locale}
                readOnly={readOnly}
                defaultOpen={section === 'dates'}
                onChange={(changes) => {
                  if (changes.dueDate !== undefined) update({ dueDate: changes.dueDate });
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
              <div
                className="card-description-frame"
                data-editing={editingDescription ? 'true' : undefined}
                data-empty={!editingDescription && !current.description.trim() ? 'true' : undefined}
              >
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
                            const created = await addAttachmentFiles([file]);
                            return created[0]?.url ?? '';
                          },
                          onInsertFile: (file: File) => {
                            void addAttachmentFiles([file]);
                          },
                        }
                      : {})}
                    ariaLabel={fa ? 'توضیحات کارت' : 'Card description'}
                  />
                ) : current.description.trim() ? (
                  <MarkdownView value={current.description} />
                ) : (
                  <p className="m-0 text-sm text-text-muted">
                    {fa ? 'توضیحی اضافه نشده است.' : 'No description added yet.'}
                  </p>
                )}
              </div>
            </section>
            {(section === 'checklist' || checklists.length > 0) && (
              <CardChecklists
                checklists={checklists}
                locale={locale}
                readOnly={readOnly}
                allowMultiple={!onCreateChecklist}
                onChange={(next) => {
                  if (onCreateChecklist) {
                    update({ checklists: next });
                    return;
                  }
                  setLocalChecklists(next);
                  update({ checklists: next });
                }}
                {...(onCreateChecklist ? { onCreateChecklist } : {})}
                {...(onRenameChecklist ? { onRenameChecklist } : {})}
                {...(onDeleteChecklist ? { onDeleteChecklist } : {})}
              />
            )}
            {allowAttachments && (section === 'attachment' || attachments.length > 0) && (
              <CardAttachments
                attachments={attachments}
                locale={locale}
                readOnly={readOnly}
                {...(onUploadAttachments || onDeleteAttachment
                  ? {
                      ...(onUploadAttachments ? { onUploadFiles: onUploadAttachments } : {}),
                      ...(onDeleteAttachment ? { onDeleteAttachment } : {}),
                    }
                  : {
                      onChange: (next: CardAttachment[]) => setLocalAttachments(next),
                    })}
              />
            )}
          </fieldset>
        </div>
        <aside className="card-details-side">
          <CardActivityFeed
            comments={current.comments}
            activity={current.activity}
            locale={locale}
            canComment={canComment ?? !readOnly}
            canModerate={canModerateComments}
            accountId={accountId}
            draft={commentDrafts[current.id] ?? ''}
            onDraftChange={(value) =>
              setCommentDrafts((drafts) => ({ ...drafts, [current.id]: value }))
            }
            onComment={(bodyText) => onComment(current.id, bodyText)}
            {...(onEditComment
              ? {
                  onEditComment: (commentId: string, bodyText: string) =>
                    onEditComment(current.id, commentId, bodyText),
                }
              : {})}
            {...(onDeleteComment
              ? {
                  onDeleteComment: (commentId: string) => onDeleteComment(current.id, commentId),
                }
              : {})}
          />
        </aside>
      </div>
    </CardDetailsShell>
  );
}
