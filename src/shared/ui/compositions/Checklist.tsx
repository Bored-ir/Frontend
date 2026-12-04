import { useId, useState, type ReactNode } from 'react';
import type { UiSurface } from '../glass';
import { Button } from '../primitives/Button';
import { Checkbox } from '../primitives/Checkbox';
import { TextInput } from '../primitives/Input';
import { ProgressBar } from '../primitives/Progress';

export type ChecklistItem = { id: string; label: string; completed: boolean };
export type ChecklistProps = {
  title: string;
  items: readonly ChecklistItem[];
  onToggle: (id: string, completed: boolean) => void;
  onAdd?: (label: string) => void;
  itemActions?: (item: ChecklistItem) => ReactNode;
  headerActions?: ReactNode;
  formatProgress?: (completed: number, total: number) => string;
  addPlaceholder?: string;
  disabled?: boolean;
  surface?: UiSurface;
  labels?: { empty: string; add: string; newItem: string; completed: string };
};
const defaultLabels = {
  empty: 'No checklist items.',
  add: 'Add item',
  newItem: 'New checklist item',
  completed: 'completed',
};
export function Checklist({
  title,
  items,
  onToggle,
  onAdd,
  itemActions,
  headerActions,
  formatProgress,
  addPlaceholder,
  disabled,
  surface = 'solid',
  labels = defaultLabels,
}: ChecklistProps) {
  const titleId = useId();
  const [draft, setDraft] = useState('');
  const done = items.filter((item) => item.completed).length;
  const progress =
    formatProgress?.(done, items.length) ?? `${done}/${items.length} ${labels.completed}`;
  return (
    <section aria-labelledby={titleId} className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="font-semibold text-text">
          {title}
        </h3>
        <p role="status" className="text-xs text-text-muted">
          {progress}
        </p>
        {headerActions}
      </div>
      <ProgressBar label={title} value={done} max={items.length || 1} valueText={progress} />
      {items.length ? (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              data-completed={item.completed}
              className={itemActions ? 'flex flex-wrap items-center gap-2' : undefined}
            >
              <Checkbox
                label={item.label}
                checked={item.completed}
                disabled={disabled}
                onChange={(event) => onToggle(item.id, event.target.checked)}
                className="min-w-0 items-start [overflow-wrap:anywhere]"
              />
              {itemActions?.(item)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-text-muted">{labels.empty}</p>
      )}
      {onAdd ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!disabled && draft.trim()) {
              onAdd(draft.trim());
              setDraft('');
            }
          }}
        >
          <TextInput
            surface={surface}
            {...(addPlaceholder
              ? { 'aria-label': labels.newItem, placeholder: addPlaceholder }
              : { label: labels.newItem })}
            value={draft}
            disabled={disabled}
            onChange={(event) => setDraft(event.target.value)}
            containerClassName="min-w-0 flex-1"
          />
          <Button
            type="submit"
            surface={surface}
            size="sm"
            variant={addPlaceholder ? 'outline' : 'primary'}
            disabled={disabled || !draft.trim()}
          >
            {labels.add}
          </Button>
        </form>
      ) : null}
    </section>
  );
}
