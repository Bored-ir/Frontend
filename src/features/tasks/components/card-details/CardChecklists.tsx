import { useRef, useState } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import type { ChecklistItem } from '../../../../shared/ui/compositions/Checklist';
import { Button } from '../../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../../shared/ui/primitives/Checkbox';
import { TextInput } from '../../../../shared/ui/primitives/Input';
import { ProgressBar } from '../../../../shared/ui/primitives/Progress';
import { GripIcon, PlusIcon, XIcon } from '../../../../shared/ui/primitives/icons';
import type { TaskChecklistAction, TaskChecklistGroup } from '../../types/task-types';

function ChecklistItemRow({
  item,
  readOnly,
  pending,
  allowToggle,
  locale,
  dragRef,
  handleRef,
  dragging,
  onToggle,
  onRename,
  onDelete,
}: {
  item: ChecklistItem;
  readOnly?: boolean;
  pending: boolean;
  allowToggle: boolean;
  locale: 'en' | 'fa';
  dragRef?: (node: HTMLElement | null) => void;
  handleRef?: (node: HTMLElement | null) => void;
  dragging?: boolean;
  onToggle: (completed: boolean) => void;
  onRename: (label: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  const fa = locale === 'fa';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.label);
  return (
    <li ref={dragRef} className="card-checklist-item" data-dragging={dragging || undefined}>
      {handleRef && (
        <button
          type="button"
          disabled={pending}
          ref={handleRef}
          className="card-checklist-grip"
          aria-label={fa ? 'جابه‌جایی' : 'Reorder item'}
        >
          <GripIcon />
        </button>
      )}
      <Checkbox
        label={item.label}
        hideLabel={editing}
        checked={item.completed}
        disabled={!allowToggle}
        onChange={(event) => onToggle(event.target.checked)}
      />
      {editing ? (
        <form
          className="flex min-w-0 flex-1 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!draft.trim() || pending) return;
            void onRename(draft.trim()).then((saved) => {
              if (saved) setEditing(false);
            });
          }}
        >
          <TextInput
            aria-label={fa ? 'متن آیتم' : 'Item text'}
            disabled={pending}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            containerClassName="min-w-0 flex-1"
          />
          <Button type="submit" size="sm" className="shrink-0 self-center" disabled={pending}>
            {fa ? 'ذخیره' : 'Save'}
          </Button>
        </form>
      ) : (
        !readOnly && (
          <div className="ms-auto flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => {
                setDraft(item.label);
                setEditing(true);
              }}
            >
              {fa ? 'ویرایش' : 'Edit'}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={pending}
              aria-label={fa ? 'حذف آیتم' : 'Delete item'}
              onClick={onDelete}
            >
              <XIcon />
            </Button>
          </div>
        )
      )}
    </li>
  );
}

function SortableItem({
  item,
  index,
  groupId,
  pending,
  allowToggle,
  locale,
  onToggle,
  onRename,
  onDelete,
}: {
  item: ChecklistItem;
  index: number;
  groupId: string;
  pending: boolean;
  allowToggle: boolean;
  locale: 'en' | 'fa';
  onToggle: (completed: boolean) => void;
  onRename: (label: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  const { ref, handleRef, isDragSource } = useSortable({
    id: item.id,
    index,
    type: 'checklist-item',
    accept: 'checklist-item',
    group: groupId,
  });
  return (
    <ChecklistItemRow
      item={item}
      pending={pending}
      allowToggle={allowToggle}
      locale={locale}
      dragRef={ref}
      handleRef={handleRef}
      dragging={isDragSource}
      onToggle={onToggle}
      onRename={onRename}
      onDelete={onDelete}
    />
  );
}

function ChecklistItemView({
  item,
  index,
  groupId,
  sortable,
  readOnly,
  pending,
  allowToggle,
  locale,
  onToggle,
  onRename,
  onDelete,
}: {
  item: ChecklistItem;
  index: number;
  groupId: string;
  sortable: boolean;
  readOnly: boolean;
  pending: boolean;
  allowToggle: boolean;
  locale: 'en' | 'fa';
  onToggle: (completed: boolean) => void;
  onRename: (label: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  // Disabled dnd-kit sortables become inert buttons and block member toggles.
  if (readOnly || !sortable) {
    return (
      <ChecklistItemRow
        item={item}
        readOnly={readOnly}
        pending={pending}
        allowToggle={allowToggle}
        locale={locale}
        onToggle={onToggle}
        onRename={onRename}
        onDelete={onDelete}
      />
    );
  }
  return (
    <SortableItem
      item={item}
      index={index}
      groupId={groupId}
      pending={pending}
      allowToggle={allowToggle}
      locale={locale}
      onToggle={onToggle}
      onRename={onRename}
      onDelete={onDelete}
    />
  );
}

export function CardChecklists({
  checklists,
  locale,
  readOnly,
  allowItemToggle,
  mutationPending,
  onChange,
  onAction,
}: {
  checklists: TaskChecklistGroup[];
  locale: 'en' | 'fa';
  readOnly: boolean;
  allowItemToggle: boolean;
  mutationPending: boolean;
  onChange: (checklists: TaskChecklistGroup[]) => void | Promise<void>;
  onAction?: (action: TaskChecklistAction) => Promise<void>;
}) {
  const fa = locale === 'fa';
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [titleDrafts, setTitleDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const busy = useRef(false);
  const pending = mutationPending || saving;
  const canToggle = allowItemToggle && !pending;

  function updateGroup(id: string, updater: (group: TaskChecklistGroup) => TaskChecklistGroup) {
    return onChange(checklists.map((group) => (group.id === id ? updater(group) : group)));
  }

  async function change(action: TaskChecklistAction, applyLocal: () => void | Promise<void>) {
    if (pending || busy.current) return false;
    busy.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      if (onAction) await onAction(action);
      else await applyLocal();
      return true;
    } catch (error) {
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : fa
            ? 'ذخیرهٔ تغییر چک‌لیست انجام نشد.'
            : 'Could not save the checklist change.',
      );
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function createChecklist() {
    const title =
      checklists.length === 0 ? (fa ? 'چک‌لیست' : 'Checklist') : fa ? 'چک‌لیست جدید' : 'Checklist';
    void change({ type: 'create', title }, () =>
      onChange([...checklists, { id: crypto.randomUUID(), title, items: [] }]),
    );
  }

  return (
    <section className="card-details-section" aria-label={fa ? 'چک‌لیست‌ها' : 'Checklists'}>
      <header>
        <h3>{fa ? 'چک‌لیست‌ها' : 'Checklists'}</h3>
        {!readOnly && (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => void createChecklist()}
          >
            <PlusIcon />
            {fa ? 'افزودن چک‌لیست' : 'Add checklist'}
          </Button>
        )}
      </header>
      {saveError ? (
        <p role="alert" className="mb-2 text-sm text-danger">
          {saveError}
        </p>
      ) : null}
      {checklists.length === 0 ? (
        <p className="text-sm text-text-muted">
          {fa ? 'هنوز چک‌لیستی نیست.' : 'No checklists yet.'}
        </p>
      ) : (
        checklists.map((group) => {
          const done = group.items.filter((item) => item.completed).length;
          const percent = group.items.length ? Math.round((done / group.items.length) * 100) : 0;
          return (
            <div key={group.id} className="card-checklist-group">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {titleDrafts[group.id] !== undefined ? (
                  <form
                    className="flex min-w-0 flex-1 items-center gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const title = titleDrafts[group.id]?.trim();
                      if (!title) return;
                      void change({ type: 'rename', id: Number(group.id), title }, () =>
                        updateGroup(group.id, (current) => ({ ...current, title })),
                      ).then((saved) => {
                        if (!saved) return;
                        setTitleDrafts((current) => {
                          const next = { ...current };
                          delete next[group.id];
                          return next;
                        });
                      });
                    }}
                  >
                    <TextInput
                      aria-label={fa ? 'عنوان چک‌لیست' : 'Checklist title'}
                      disabled={pending}
                      value={titleDrafts[group.id] ?? ''}
                      onChange={(event) =>
                        setTitleDrafts((current) => ({
                          ...current,
                          [group.id]: event.target.value,
                        }))
                      }
                      containerClassName="min-w-0 flex-1"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="shrink-0 self-center"
                      disabled={pending}
                    >
                      {fa ? 'ذخیره' : 'Save'}
                    </Button>
                  </form>
                ) : (
                  <>
                    <h4 className="m-0 flex-1 text-sm font-semibold text-text">{group.title}</h4>
                    {!readOnly && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() =>
                            setTitleDrafts((current) => ({ ...current, [group.id]: group.title }))
                          }
                        >
                          {fa ? 'تغییر نام' : 'Rename'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={pending}
                          aria-label={fa ? 'حذف چک‌لیست' : 'Delete checklist'}
                          onClick={() => {
                            void change({ type: 'remove', id: Number(group.id) }, () =>
                              onChange(checklists.filter((item) => item.id !== group.id)),
                            );
                          }}
                        >
                          <XIcon />
                        </Button>
                      </>
                    )}
                  </>
                )}
              </div>
              <ProgressBar
                label={group.title}
                value={done}
                max={group.items.length || 1}
                valueText={`${percent}%`}
              />
              <p className="mt-2 mb-2 text-xs text-text-muted">
                {done}/{group.items.length} · {percent}%
              </p>
              <DragDropProvider
                onDragEnd={(event) => {
                  if (readOnly || pending || onAction || event.canceled) return;
                  const { source, target } = event.operation;
                  if (!isSortable(source) || !isSortable(target)) return;
                  if (String(source.group) !== group.id || source.index === target.index) return;
                  const next = [...group.items];
                  const [moved] = next.splice(source.index, 1);
                  if (!moved) return;
                  next.splice(target.index, 0, moved);
                  updateGroup(group.id, (current) => ({ ...current, items: next }));
                }}
              >
                <ul className="m-0 list-none p-0">
                  {group.items.map((item, index) => (
                    <ChecklistItemView
                      key={item.id}
                      item={item}
                      index={index}
                      groupId={group.id}
                      readOnly={readOnly}
                      sortable={!onAction}
                      pending={pending}
                      allowToggle={canToggle}
                      locale={locale}
                      onToggle={(completed) => {
                        if (!canToggle) return;
                        void change(
                          { type: 'update-item', id: Number(item.id), is_completed: completed },
                          () =>
                            updateGroup(group.id, (current) => ({
                              ...current,
                              items: current.items.map((entry) =>
                                entry.id === item.id ? { ...entry, completed } : entry,
                              ),
                            })),
                        );
                      }}
                      onRename={(label) =>
                        change({ type: 'update-item', id: Number(item.id), content: label }, () =>
                          updateGroup(group.id, (current) => ({
                            ...current,
                            items: current.items.map((entry) =>
                              entry.id === item.id ? { ...entry, label } : entry,
                            ),
                          })),
                        )
                      }
                      onDelete={() => {
                        void change({ type: 'remove-item', id: Number(item.id) }, () =>
                          updateGroup(group.id, (current) => ({
                            ...current,
                            items: current.items.filter((entry) => entry.id !== item.id),
                          })),
                        );
                      }}
                    />
                  ))}
                </ul>
              </DragDropProvider>
              {!readOnly && (
                <form
                  className="mt-2 flex flex-col gap-1.5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const label = drafts[group.id]?.trim();
                    if (!label) return;
                    void change({ type: 'add-item', id: Number(group.id), content: label }, () =>
                      updateGroup(group.id, (current) => ({
                        ...current,
                        items: [
                          ...current.items,
                          { id: crypto.randomUUID(), label, completed: false },
                        ],
                      })),
                    ).then((saved) => {
                      if (saved) setDrafts((current) => ({ ...current, [group.id]: '' }));
                    });
                  }}
                >
                  <span className="text-sm font-medium text-text">
                    {fa ? 'آیتم جدید' : 'New item'}
                  </span>
                  <div className="flex min-w-0 items-center gap-2">
                    <TextInput
                      aria-label={fa ? 'آیتم جدید' : 'New item'}
                      disabled={pending}
                      value={drafts[group.id] ?? ''}
                      onChange={(event) =>
                        setDrafts((current) => ({ ...current, [group.id]: event.target.value }))
                      }
                      containerClassName="min-w-0 flex-1"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="shrink-0 self-center"
                      disabled={pending || !(drafts[group.id] ?? '').trim()}
                    >
                      {fa ? 'افزودن' : 'Add'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}
