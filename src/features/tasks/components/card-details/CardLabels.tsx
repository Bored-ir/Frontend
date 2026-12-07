import { useId, useRef, useState } from 'react';
import { cn } from '../../../../shared/lib/cn';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
import { Button } from '../../../../shared/ui/primitives/Button';
import { SearchInput, TextInput } from '../../../../shared/ui/primitives/Input';
import { PlusIcon, XIcon } from '../../../../shared/ui/primitives/icons';
import { labelColorStyles, labelToneClass } from '../../lib/label-colors';
import {
  TASK_LABEL_COLORS,
  type CardLabel as TaskLabel,
  type TaskLabelColor,
} from '../../lib/card-defaults';

const COLLAPSED_COUNT = 3;

export function CardLabels({
  labels,
  selectedIds,
  locale,
  readOnly,
  mutationPending,
  onSelectedChange,
  onLabelsChange,
  onCreateLabel,
  onUpdateLabel,
  onDeleteLabel,
  allowColors = true,
}: {
  labels: TaskLabel[];
  selectedIds: string[];
  locale: 'en' | 'fa';
  readOnly?: boolean;
  mutationPending: boolean;
  onSelectedChange: (ids: string[]) => void | Promise<void>;
  onLabelsChange?: (labels: TaskLabel[]) => void;
  onCreateLabel?: (input: {
    name: string;
    color: TaskLabelColor;
  }) => void | Promise<TaskLabel | void>;
  onUpdateLabel?: (input: {
    id: string;
    name: string;
    color: TaskLabelColor;
  }) => void | Promise<void>;
  onDeleteLabel?: (id: string) => void | Promise<void>;
  allowColors?: boolean;
}) {
  const fa = locale === 'fa';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftColor, setDraftColor] = useState<TaskLabelColor>('blue');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pending = saving || mutationPending;
  const [error, setError] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen, 'input');
  const selected = labels.filter((label) => selectedIds.includes(label.id));
  const visible = expanded ? selected : selected.slice(0, COLLAPSED_COUNT);
  const hiddenCount = Math.max(0, selected.length - visible.length);
  const filtered = labels.filter((label) =>
    label.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function changeLabels(operation: () => void | Promise<void>) {
    if (readOnly || pending) return;
    panelRef.current?.focus({ preventScroll: true });
    setSaving(true);
    setError('');
    try {
      await operation();
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message.trim()
          ? cause.message
          : fa
            ? 'ذخیره برچسب ناموفق بود.'
            : 'Could not save label.',
      );
    } finally {
      setSaving(false);
    }
  }

  function toggle(id: string) {
    return changeLabels(() =>
      onSelectedChange(
        selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
      ),
    );
  }

  function deleteLabel(id: string) {
    return changeLabels(async () => {
      if (onDeleteLabel) await onDeleteLabel(id);
      else onLabelsChange?.(labels.filter((label) => label.id !== id));
      if (selectedIds.includes(id)) {
        await onSelectedChange(selectedIds.filter((selected) => selected !== id));
      }
      if (editingId === id) setEditingId(null);
    });
  }

  function saveLabel() {
    const name = draftName.trim();
    if (!name) return;
    return changeLabels(async () => {
      if (editingId) {
        if (onUpdateLabel) {
          await onUpdateLabel({ id: editingId, name, color: draftColor });
        } else {
          onLabelsChange?.(
            labels.map((label) =>
              label.id === editingId ? { ...label, name, color: draftColor } : label,
            ),
          );
        }
      } else if (onCreateLabel) {
        const created = await onCreateLabel({ name, color: draftColor });
        if (created?.id) await onSelectedChange([...selectedIds, created.id]);
      } else {
        const id = crypto.randomUUID();
        onLabelsChange?.([...labels, { id, name, color: draftColor }]);
        await onSelectedChange([...selectedIds, id]);
      }
      setDraftName('');
      setDraftColor('blue');
      setEditingId(null);
    });
  }

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'برچسب‌ها' : 'Labels'}</span>
      <div className="card-labels-row">
        {visible.map((label) => {
          const color = label.color ?? 'blue';
          return (
            <span key={label.id} className={labelToneClass(color, false)}>
              {label.name || labelColorStyles[color].label}
            </span>
          );
        })}
        {hiddenCount > 0 && (
          <button
            type="button"
            className="card-label-chip card-label-more"
            onClick={() => setExpanded(true)}
          >
            +{hiddenCount}
          </button>
        )}
        {expanded && selected.length > COLLAPSED_COUNT && (
          <Button variant="ghost" size="sm" onClick={() => setExpanded(false)}>
            {fa ? 'کمتر' : 'Show fewer'}
          </Button>
        )}
        {!readOnly && (
          <div ref={rootRef} className="relative inline-flex">
            <button
              type="button"
              className="card-meta-add"
              aria-disabled={pending && !open}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              aria-label={fa ? 'مدیریت برچسب‌ها' : 'Manage labels'}
              onClick={() => {
                if (pending && !open) return;
                setOpen((value) => !value);
              }}
            >
              <PlusIcon />
            </button>
            {open && typeof document !== 'undefined' ? (
              <OverlayPortal>
                <div
                  ref={panelRef}
                  id={panelId}
                  role="dialog"
                  tabIndex={-1}
                  aria-label={fa ? 'برچسب‌ها' : 'Labels'}
                  className={cn('card-picker')}
                  style={panelStyle}
                  onKeyDown={popup.onKeyDown}
                >
                  <SearchInput
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={fa ? 'جست‌وجوی برچسب' : 'Search labels'}
                    aria-label={fa ? 'جست‌وجوی برچسب' : 'Search labels'}
                  />
                  <ul className="card-picker-list">
                    {filtered.map((label) => {
                      const pressed = selectedIds.includes(label.id);
                      const color = label.color ?? 'blue';
                      return (
                        <li key={label.id} className="card-label-picker-row">
                          <button
                            type="button"
                            aria-pressed={pressed}
                            disabled={readOnly || pending}
                            onClick={() => void toggle(label.id)}
                          >
                            <span className={labelToneClass(color, false)}>
                              {label.name || labelColorStyles[color].label}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="card-label-picker-action text-xs"
                            disabled={readOnly || pending}
                            onClick={() => {
                              setEditingId(label.id);
                              setDraftName(label.name);
                              setDraftColor(color);
                            }}
                          >
                            {fa ? 'ویرایش' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            className="card-label-picker-action"
                            disabled={readOnly || pending}
                            aria-label={fa ? 'حذف برچسب' : 'Delete label'}
                            onClick={() => void deleteLabel(label.id)}
                          >
                            <XIcon className="size-3.5 text-danger" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-3 space-y-2 border-t border-border pt-3">
                    <TextInput
                      label={
                        editingId
                          ? fa
                            ? 'ویرایش برچسب'
                            : 'Edit label'
                          : fa
                            ? 'برچسب جدید'
                            : 'New label'
                      }
                      value={draftName}
                      onChange={(event) => setDraftName(event.target.value)}
                    />
                    {allowColors ? (
                      <div
                        className="card-color-grid"
                        role="group"
                        aria-label={fa ? 'رنگ' : 'Color'}
                      >
                        {TASK_LABEL_COLORS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            className={cn('card-color-swatch', labelToneClass(color, false))}
                            style={{ backgroundColor: labelColorStyles[color].fill }}
                            aria-label={labelColorStyles[color].label}
                            aria-pressed={draftColor === color}
                            onClick={() => setDraftColor(color)}
                          />
                        ))}
                      </div>
                    ) : null}
                    {error ? (
                      <p role="alert" className="m-0 text-xs text-danger-foreground">
                        {error}
                      </p>
                    ) : null}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={readOnly || !draftName.trim() || pending}
                        onClick={() => {
                          void saveLabel();
                        }}
                      >
                        {saving
                          ? fa
                            ? 'در حال ذخیره…'
                            : 'Saving…'
                          : editingId
                            ? fa
                              ? 'ذخیره'
                              : 'Save'
                            : fa
                              ? 'ایجاد'
                              : 'Create'}
                      </Button>
                      {editingId && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingId(null);
                            setDraftName('');
                            setDraftColor('blue');
                          }}
                        >
                          {fa ? 'انصراف' : 'Cancel'}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </OverlayPortal>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
