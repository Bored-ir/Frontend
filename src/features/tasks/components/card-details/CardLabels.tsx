import { useId, useRef, useState } from 'react';
import { cn } from '../../../../shared/lib/cn';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
import { Button } from '../../../../shared/ui/primitives/Button';
import { SearchInput, TextInput } from '../../../../shared/ui/primitives/Input';
import { Switch } from '../../../../shared/ui/primitives/Switch';
import { CheckIcon, PlusIcon, TrashIcon } from '../../../../shared/ui/primitives/icons';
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
  onSelectedChange: (ids: string[]) => void;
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
  const [colorblind, setColorblind] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftColor, setDraftColor] = useState<TaskLabelColor>('blue');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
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

  function toggle(id: string) {
    if (readOnly) return;
    onSelectedChange(
      selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
    );
  }

  async function saveLabel() {
    const name = draftName.trim();
    if (!name || pending) return;
    setError('');
    setPending(true);
    try {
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
        if (created?.id) onSelectedChange([...selectedIds, created.id]);
      } else {
        const id = crypto.randomUUID();
        onLabelsChange?.([...labels, { id, name, color: draftColor }]);
        onSelectedChange([...selectedIds, id]);
      }
      setDraftName('');
      setDraftColor('blue');
      setEditingId(null);
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message.trim()
          ? cause.message
          : fa
            ? 'ذخیره برچسب ناموفق بود.'
            : 'Could not save label.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'برچسب‌ها' : 'Labels'}</span>
      <div className="card-labels-row">
        {visible.map((label) => {
          const color = label.color ?? 'blue';
          return (
            <span key={label.id} className={labelToneClass(color, colorblind)}>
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
        {(!readOnly || open) && (
          <div ref={rootRef} className="relative inline-flex">
            <button
              type="button"
              className="card-meta-add"
              disabled={readOnly}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              aria-label={fa ? 'مدیریت برچسب‌ها' : 'Manage labels'}
              onClick={() => {
                if (readOnly) return;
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
                  <div className="mt-2">
                    <Switch
                      checked={colorblind}
                      onCheckedChange={setColorblind}
                      label={fa ? 'حالت مناسب کوررنگی' : 'Colorblind-friendly mode'}
                    />
                  </div>
                  <ul className="card-picker-list">
                    {filtered.map((label) => {
                      const pressed = selectedIds.includes(label.id);
                      const color = label.color ?? 'blue';
                      return (
                        <li key={label.id}>
                          <button
                            type="button"
                            aria-pressed={pressed}
                            onClick={() => toggle(label.id)}
                          >
                            <span className={labelToneClass(color, colorblind)}>
                              {label.name || labelColorStyles[color].label}
                            </span>
                            <span className="ms-auto inline-flex gap-1">
                              {pressed ? <CheckIcon className="size-4 text-primary" /> : null}
                              <span
                                role="button"
                                tabIndex={0}
                                className="text-xs text-text-muted underline"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setEditingId(label.id);
                                  setDraftName(label.name);
                                  setDraftColor(color);
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    setEditingId(label.id);
                                    setDraftName(label.name);
                                    setDraftColor(color);
                                  }
                                }}
                              >
                                {fa ? 'ویرایش' : 'Edit'}
                              </span>
                              <button
                                type="button"
                                className="text-danger"
                                aria-label={fa ? 'حذف برچسب' : 'Delete label'}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void (async () => {
                                    if (onDeleteLabel) await onDeleteLabel(label.id);
                                    else
                                      onLabelsChange?.(
                                        labels.filter((item) => item.id !== label.id),
                                      );
                                    onSelectedChange(selectedIds.filter((id) => id !== label.id));
                                    if (editingId === label.id) setEditingId(null);
                                  })();
                                }}
                              >
                                <TrashIcon className="size-3.5" />
                              </button>
                            </span>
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
                            className={cn('card-color-swatch', labelToneClass(color, colorblind))}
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
                        {pending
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
