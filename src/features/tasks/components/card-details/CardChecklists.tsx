import { useState } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import type { ChecklistItem } from '../../../../shared/ui/compositions/Checklist';
import { Button } from '../../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../../shared/ui/primitives/Checkbox';
import { TextInput } from '../../../../shared/ui/primitives/Input';
import { ProgressBar } from '../../../../shared/ui/primitives/Progress';
import { GripIcon, PlusIcon, XIcon } from '../../../../shared/ui/primitives/icons';
import type { CardChecklistGroup as TaskChecklistGroup } from '../../lib/card-defaults';

function ChecklistItemRow({
  item,
  readOnly,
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
  allowToggle: boolean;
  locale: 'en' | 'fa';
  dragRef?: (node: HTMLElement | null) => void;
  handleRef?: (node: HTMLElement | null) => void;
  dragging?: boolean;
  onToggle: (completed: boolean) => void;
  onRename: (label: string) => void;
  onDelete: () => void;
}) {
  const fa = locale === 'fa';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.label);
  return (
    <li ref={dragRef} className="card-checklist-item" data-dragging={dragging || undefined}>
      {!readOnly && (
        <button
          type="button"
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
            if (!draft.trim()) return;
            onRename(draft.trim());
            setEditing(false);
          }}
        >
          <TextInput
            aria-label={fa ? 'متن آیتم' : 'Item text'}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            containerClassName="min-w-0 flex-1"
          />
          <Button type="submit" size="sm" className="shrink-0 self-center">
            {fa ? 'ذخیره' : 'Save'}
          </Button>
        </form>
      ) : (
        !readOnly && (
          <div className="ms-auto flex gap-1">
            <Button
              variant="ghost"
              size="sm"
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
  allowToggle,
  locale,
  onToggle,
  onRename,
  onDelete,
}: {
  item: ChecklistItem;
  index: number;
  groupId: string;
  allowToggle: boolean;
  locale: 'en' | 'fa';
  onToggle: (completed: boolean) => void;
  onRename: (label: string) => void;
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
  readOnly,
  allowToggle,
  locale,
  onToggle,
  onRename,
  onDelete,
}: {
  item: ChecklistItem;
  index: number;
  groupId: string;
  readOnly?: boolean;
  allowToggle: boolean;
  locale: 'en' | 'fa';
  onToggle: (completed: boolean) => void;
  onRename: (label: string) => void;
  onDelete: () => void;
}) {
  // Disabled dnd-kit sortables become inert buttons and block member toggles.
  if (readOnly) {
    return (
      <ChecklistItemRow
        item={item}
        readOnly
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
  onChange,
  onCreateChecklist,
  onRenameChecklist,
  onDeleteChecklist,
  allowMultiple = true,
}: {
  checklists: TaskChecklistGroup[];
  locale: 'en' | 'fa';
  readOnly?: boolean;
  /** Members may toggle items while the rest of the card stays read-only. */
  allowItemToggle?: boolean;
  onChange: (checklists: TaskChecklistGroup[]) => void;
  onCreateChecklist?: (title: string) => void | Promise<void>;
  onRenameChecklist?: (id: string, title: string) => void | Promise<void>;
  onDeleteChecklist?: (id: string) => void | Promise<void>;
  /** When false, only the first checklist may exist (demo-only constraint). */
  allowMultiple?: boolean;
}) {
  const fa = locale === 'fa';
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [titleDrafts, setTitleDrafts] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const canToggle = allowItemToggle !== false;
  const canAdd = !readOnly && !pending && (allowMultiple || checklists.length === 0);

  function updateGroup(id: string, updater: (group: TaskChecklistGroup) => TaskChecklistGroup) {
    onChange(checklists.map((group) => (group.id === id ? updater(group) : group)));
  }

  async function createChecklist() {
    if (!canAdd) return;
    const title =
      checklists.length === 0 ? (fa ? 'چک‌لیست' : 'Checklist') : fa ? 'چک‌لیست جدید' : 'Checklist';
    setCreateError(null);
    if (!onCreateChecklist) {
      onChange([...checklists, { id: crypto.randomUUID(), title, items: [] }]);
      return;
    }
    // Show the new box immediately, then persist. Roll back if the API fails.
    const previous = checklists;
    const optimistic = { id: crypto.randomUUID(), title, items: [] as TaskChecklistGroup['items'] };
    onChange([...previous, optimistic]);
    setPending(true);
    try {
      await onCreateChecklist(title);
    } catch (error) {
      onChange(previous);
      setCreateError(
        error instanceof Error && error.message
          ? error.message
          : fa
            ? 'ذخیرهٔ چک‌لیست روی سرور انجام نشد.'
            : 'Checklist was not saved on the server.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card-details-section" aria-label={fa ? 'چک‌لیست‌ها' : 'Checklists'}>
      <header>
        <h3>{fa ? 'چک‌لیست‌ها' : 'Checklists'}</h3>
        {canAdd && (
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
      {createError ? (
        <p role="alert" className="mb-2 text-sm text-danger">
          {createError}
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
                      void (async () => {
                        if (onRenameChecklist) {
                          setPending(true);
                          try {
                            await onRenameChecklist(group.id, title);
                          } finally {
                            setPending(false);
                          }
                        } else {
                          updateGroup(group.id, (current) => ({ ...current, title }));
                        }
                        setTitleDrafts((current) => {
                          const next = { ...current };
                          delete next[group.id];
                          return next;
                        });
                      })();
                    }}
                  >
                    <TextInput
                      aria-label={fa ? 'عنوان چک‌لیست' : 'Checklist title'}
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
                            void (async () => {
                              const remaining = checklists.filter((item) => item.id !== group.id);
                              onChange(remaining);
                              const checklistId = Number(group.id);
                              if (
                                !onDeleteChecklist ||
                                !Number.isSafeInteger(checklistId) ||
                                checklistId <= 0
                              ) {
                                return;
                              }
                              setPending(true);
                              try {
                                await onDeleteChecklist(group.id);
                              } catch {
                                onChange(checklists);
                              } finally {
                                setPending(false);
                              }
                            })();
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
                  if (readOnly || event.canceled) return;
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
                      {...(readOnly !== undefined ? { readOnly } : {})}
                      allowToggle={canToggle}
                      locale={locale}
                      onToggle={(completed) => {
                        if (!canToggle) return;
                        updateGroup(group.id, (current) => ({
                          ...current,
                          items: current.items.map((entry) =>
                            entry.id === item.id ? { ...entry, completed } : entry,
                          ),
                        }));
                      }}
                      onRename={(label) =>
                        updateGroup(group.id, (current) => ({
                          ...current,
                          items: current.items.map((entry) =>
                            entry.id === item.id ? { ...entry, label } : entry,
                          ),
                        }))
                      }
                      onDelete={() =>
                        updateGroup(group.id, (current) => ({
                          ...current,
                          items: current.items.filter((entry) => entry.id !== item.id),
                        }))
                      }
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
                    updateGroup(group.id, (current) => ({
                      ...current,
                      items: [
                        ...current.items,
                        { id: crypto.randomUUID(), label, completed: false },
                      ],
                    }));
                    setDrafts((current) => ({ ...current, [group.id]: '' }));
                  }}
                >
                  <span className="text-sm font-medium text-text">
                    {fa ? 'آیتم جدید' : 'New item'}
                  </span>
                  <div className="flex min-w-0 items-center gap-2">
                    <TextInput
                      aria-label={fa ? 'آیتم جدید' : 'New item'}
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
                      disabled={!(drafts[group.id] ?? '').trim()}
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
