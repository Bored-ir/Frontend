import { useState } from 'react';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import type { ChecklistItem } from '../../../../shared/ui/compositions/Checklist';
import { Button } from '../../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../../shared/ui/primitives/Checkbox';
import { TextInput } from '../../../../shared/ui/primitives/Input';
import { ProgressBar } from '../../../../shared/ui/primitives/Progress';
import { GripIcon, PlusIcon, TrashIcon } from '../../../../shared/ui/primitives/icons';
import type { CardChecklistGroup as TaskChecklistGroup } from '../../lib/card-defaults';

function SortableItem({
  item,
  index,
  groupId,
  readOnly,
  canToggle,
  locale,
  onToggle,
  onRename,
  onDelete,
}: {
  item: ChecklistItem;
  index: number;
  groupId: string;
  readOnly?: boolean;
  canToggle: boolean;
  locale: 'en' | 'fa';
  onToggle: (completed: boolean) => void;
  onRename: (label: string) => void;
  onDelete: () => void;
}) {
  const fa = locale === 'fa';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.label);
  const { ref, handleRef, isDragSource } = useSortable({
    id: item.id,
    index,
    type: 'checklist-item',
    accept: 'checklist-item',
    group: groupId,
    disabled: Boolean(readOnly),
  });
  return (
    <li ref={ref} className="card-checklist-item" data-dragging={isDragSource || undefined}>
      <button
        type="button"
        ref={handleRef}
        className="card-checklist-grip"
        aria-label={fa ? 'جابه‌جایی' : 'Reorder item'}
        hidden={readOnly}
        disabled={readOnly}
      >
        <GripIcon />
      </button>
      <Checkbox
        label={item.label}
        hideLabel={editing}
        checked={item.completed}
        disabled={!canToggle}
        onChange={(event) => onToggle(event.target.checked)}
      />
      {editing ? (
        <form
          className="flex min-w-0 flex-1 gap-2"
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
          <Button type="submit" size="sm">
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
              <TrashIcon />
            </Button>
          </div>
        )
      )}
    </li>
  );
}

export function CardChecklists({
  checklists,
  locale,
  readOnly,
  canToggle,
  onChange,
  onCreateChecklist,
  onRenameChecklist,
  onDeleteChecklist,
  allowMultiple = true,
}: {
  checklists: TaskChecklistGroup[];
  locale: 'en' | 'fa';
  readOnly?: boolean;
  canToggle: boolean;
  onChange: (checklists: TaskChecklistGroup[]) => void;
  onCreateChecklist?: (title: string) => void | Promise<void>;
  onRenameChecklist?: (id: string, title: string) => void | Promise<void>;
  onDeleteChecklist?: (id: string) => void | Promise<void>;
  /** API cards only support one checklist. */
  allowMultiple?: boolean;
}) {
  const fa = locale === 'fa';
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [titleDrafts, setTitleDrafts] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const canAdd = !readOnly && !pending && (allowMultiple || checklists.length === 0);

  function updateGroup(id: string, updater: (group: TaskChecklistGroup) => TaskChecklistGroup) {
    onChange(checklists.map((group) => (group.id === id ? updater(group) : group)));
  }

  async function createChecklist() {
    if (!canAdd) return;
    const title = fa ? 'چک‌لیست جدید' : 'Checklist';
    if (onCreateChecklist) {
      setPending(true);
      try {
        await onCreateChecklist(title);
      } finally {
        setPending(false);
      }
      return;
    }
    onChange([
      ...checklists,
      {
        id: crypto.randomUUID(),
        title,
        items: [],
      },
    ]);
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
                    className="flex flex-1 gap-2"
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
                    <Button type="submit" size="sm" disabled={pending}>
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
                              if (onDeleteChecklist) {
                                setPending(true);
                                try {
                                  await onDeleteChecklist(group.id);
                                } finally {
                                  setPending(false);
                                }
                                return;
                              }
                              onChange(checklists.filter((item) => item.id !== group.id));
                            })();
                          }}
                        >
                          <TrashIcon />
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
                valueText={fa ? `${percent}٪ تکمیل` : `${percent}% complete`}
              />
              <p className="mb-2 text-xs text-text-muted">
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
                    <SortableItem
                      key={item.id}
                      item={item}
                      index={index}
                      groupId={group.id}
                      {...(readOnly !== undefined ? { readOnly } : {})}
                      canToggle={canToggle}
                      locale={locale}
                      onToggle={(completed) =>
                        updateGroup(group.id, (current) => ({
                          ...current,
                          items: current.items.map((entry) =>
                            entry.id === item.id ? { ...entry, completed } : entry,
                          ),
                        }))
                      }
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
                  className="mt-2 flex flex-wrap gap-2"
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
                  <TextInput
                    label={fa ? 'آیتم جدید' : 'New item'}
                    value={drafts[group.id] ?? ''}
                    onChange={(event) =>
                      setDrafts((current) => ({ ...current, [group.id]: event.target.value }))
                    }
                    containerClassName="min-w-0 flex-1"
                  />
                  <Button type="submit" size="sm" disabled={!(drafts[group.id] ?? '').trim()}>
                    {fa ? 'افزودن' : 'Add'}
                  </Button>
                </form>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}
