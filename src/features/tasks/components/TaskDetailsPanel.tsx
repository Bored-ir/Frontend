import { useRef, useState } from 'react';
import { DropdownMenu } from '../../../shared/ui/overlays/DropdownMenu';
import { Tooltip } from '../../../shared/ui/overlays/Tooltip';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField, TextInput } from '../../../shared/ui/primitives/Input';
import {
  CalendarIcon,
  ChecklistIcon,
  MoreIcon,
  PaperclipIcon,
  PlusIcon,
  UploadIcon,
} from '../../../shared/ui/primitives/icons';
import { syncChecklistFields } from '../lib/card-defaults';
import { createAttachmentFromFile } from '../lib/create-attachment';
import { formatTaskKey } from '../lib/task-key';
import type {
  SprintTask,
  TaskColumnOption,
  TaskInput,
  TaskLabel,
  TaskPerson,
} from '../types/task-types';
import { CardActivityFeed } from './card-details/CardActivityFeed';
import { CardAttachments } from './card-details/CardAttachments';
import { CardChecklists } from './card-details/CardChecklists';
import { CardDates } from './card-details/CardDates';
import { CardDetailsShell } from './card-details/CardDetailsShell';
import { CardLabels } from './card-details/CardLabels';
import { CardMembers } from './card-details/CardMembers';
import { MarkdownRichEditor } from './editor/MarkdownRichEditor';
import { MarkdownView } from './editor/MarkdownView';

type CardDetailsFeatures = {
  attachments?: boolean;
  cover?: boolean;
  startDate?: boolean;
  labelColors?: boolean;
};

type Props = {
  task: SprintTask | null;
  open: boolean;
  columns: TaskColumnOption[];
  people: TaskPerson[];
  labels: TaskLabel[];
  locale: 'en' | 'fa';
  onClose: () => void;
  onUpdate: (id: string, changes: Partial<TaskInput>) => void;
  onComment: (id: string, body: string) => void;
  onEditComment?: (taskId: string, commentId: string, body: string) => void;
  onDeleteComment?: (taskId: string, commentId: string) => void;
  onLabelsChange?: (labels: TaskLabel[]) => void;
  readOnly?: boolean;
  sprintNumber?: number | undefined;
  features?: CardDetailsFeatures;
  onDuplicate: (task: SprintTask, presentation?: 'sprint' | 'dossier') => void;
};

export function TaskDetailsPanel({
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
  features,
}: Props) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState('');
  const [descriptionDrafts, setDescriptionDrafts] = useState<Record<string, string>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [section, setSection] = useState<'dates' | 'checklist' | 'attachment' | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const fa = locale === 'fa';

  if (!task || !open) return null;
  const current = task;
  const descriptionDraft = descriptionDrafts[current.id];
  const editingDescription = descriptionDraft !== undefined;
  const allowAttachments = features?.attachments !== false;
  const allowCover = features?.cover !== false;
  const allowStartDate = features?.startDate !== false;
  const allowLabelColors = features?.labelColors !== false;
  const cover = allowCover
    ? current.attachments.find((item) => item.id === current.coverAttachmentId)
    : undefined;

  const update = (changes: Partial<TaskInput>) => {
    if (readOnly) return;
    const synced =
      changes.checklists || changes.checklist
        ? syncChecklistFields({
            checklist: changes.checklist ?? current.checklist,
            checklists: changes.checklists ?? current.checklists,
          })
        : null;
    const memberIds = changes.memberIds;
    onUpdate(current.id, {
      ...changes,
      ...(synced ?? {}),
      ...(memberIds
        ? {
            memberIds,
            assigneeId: memberIds[0] ?? '',
          }
        : {}),
    });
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
            {!readOnly && allowCover && (
              <Tooltip content={fa ? 'کاور کارت' : 'Card cover'}>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'کاور کارت' : 'Card cover'}
                  onClick={() => coverInputRef.current?.click()}
                >
                  <UploadIcon />
                </Button>
              </Tooltip>
            )}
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
            className="flex min-w-0 flex-1 flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim()) return;
              update({ title: title.trim() });
              setEditingTitle(false);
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
      </div>
      <p className="card-details-keyline">
        <bdi>{formatTaskKey(current.backendId)}</bdi>
        {sprintNumber !== undefined ? ` · ${fa ? 'اسپرینت' : 'Sprint'} ${sprintNumber}` : ''}
      </p>
      {allowCover ? (
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file || !allowAttachments) return;
            const created = createAttachmentFromFile(file);
            update({
              attachments: [...current.attachments, created],
              coverAttachmentId: created.id,
            });
            event.target.value = '';
          }}
        />
      ) : null}
      <div className="card-details-columns">
        <div className="card-details-main">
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
                      update({
                        checklists: [
                          ...current.checklists,
                          {
                            id: crypto.randomUUID(),
                            title: fa ? 'چک‌لیست' : 'Checklist',
                            items: [],
                          },
                        ],
                      });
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
                  if (current.checklists.length === 0) {
                    update({
                      checklists: [
                        {
                          id: crypto.randomUUID(),
                          title: fa ? 'چک‌لیست' : 'Checklist',
                          items: [],
                        },
                      ],
                    });
                  }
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
              labels={labels}
              selectedIds={current.labelIds}
              locale={locale}
              readOnly={readOnly}
              allowColors={allowLabelColors}
              onSelectedChange={(labelIds) => update({ labelIds })}
              onLabelsChange={(next) => onLabelsChange?.(next)}
            />
            {(section === 'dates' ||
              (allowStartDate && current.startDate) ||
              current.dueDate) && (
              <CardDates
                key={section === 'dates' ? 'dates-editing' : `dates-${current.id}`}
                startDate={allowStartDate ? current.startDate : null}
                dueDate={current.dueDate}
                completed={current.completed}
                locale={locale}
                readOnly={readOnly}
                allowStartDate={allowStartDate}
                defaultOpen={section === 'dates'}
                onChange={(changes) => {
                  if (allowStartDate) {
                    update(changes);
                  } else if (changes.dueDate !== undefined) {
                    update({ dueDate: changes.dueDate });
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
              ) : current.description.trim() ? (
                <MarkdownView value={current.description} />
              ) : (
                <p className="text-sm text-text-muted">
                  {fa ? 'توضیحی اضافه نشده است.' : 'No description added yet.'}
                </p>
              )}
            </section>
            {(section === 'checklist' || current.checklists.length > 0) && (
              <CardChecklists
                checklists={current.checklists}
                locale={locale}
                readOnly={readOnly}
                onChange={(checklists) => update({ checklists })}
              />
            )}
            {allowAttachments &&
              (section === 'attachment' || current.attachments.length > 0 || cover) && (
                <CardAttachments
                  attachments={current.attachments}
                  coverAttachmentId={allowCover ? current.coverAttachmentId : null}
                  locale={locale}
                  readOnly={readOnly}
                  onChange={(attachments) => update({ attachments })}
                  onCoverChange={(coverAttachmentId) =>
                    allowCover ? update({ coverAttachmentId }) : undefined
                  }
                />
              )}
          </fieldset>
        </div>
        <aside className="card-details-side">
          <CardActivityFeed
            comments={current.comments}
            activity={current.activity}
            locale={locale}
            readOnly={readOnly}
            draft={commentDrafts[current.id] ?? ''}
            onDraftChange={(value) =>
              setCommentDrafts((drafts) => ({ ...drafts, [current.id]: value }))
            }
            onComment={(bodyText) => onComment(current.id, bodyText)}
            onEditComment={(commentId, bodyText) =>
              onEditComment?.(current.id, commentId, bodyText)
            }
            onDeleteComment={(commentId) => onDeleteComment?.(current.id, commentId)}
          />
        </aside>
      </div>
    </CardDetailsShell>
  );
}
