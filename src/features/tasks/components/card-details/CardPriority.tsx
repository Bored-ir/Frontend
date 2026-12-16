import { useId, useRef, useState } from 'react';
import { cn } from '../../../../shared/lib/cn';
import { taskPriorityConfig, type TaskPriority } from '../../../../shared/lib/task-priority';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
import { PriorityChip } from '../../../../shared/ui/primitives/Badge';
import { CheckIcon } from '../../../../shared/ui/primitives/icons';
import { apiTaskPriorities } from '../../api/task-schemas';

const cardPriorities = apiTaskPriorities;

export function CardPriority({
  priority,
  locale,
  readOnly,
  onChange,
}: {
  priority: TaskPriority;
  locale: 'en' | 'fa';
  readOnly?: boolean;
  onChange: (priority: TaskPriority) => void;
}) {
  const fa = locale === 'fa';
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen);
  const displayPriority = priority in taskPriorityConfig ? priority : 'medium';
  const label = fa
    ? taskPriorityConfig[displayPriority].fa
    : taskPriorityConfig[displayPriority].en;

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'اولویت' : 'Priority'}</span>
      <div ref={rootRef} className="card-meta-values">
        {readOnly ? (
          <PriorityChip priority={displayPriority} label={label} />
        ) : (
          <button
            type="button"
            className="card-meta-value-btn"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            aria-label={fa ? `اولویت: ${label}` : `Priority: ${label}`}
            onClick={() => setOpen((value) => !value)}
          >
            <PriorityChip priority={displayPriority} label={label} />
          </button>
        )}
        {open && !readOnly && typeof document !== 'undefined' ? (
          <OverlayPortal>
            <div
              ref={panelRef}
              id={panelId}
              role="dialog"
              tabIndex={-1}
              aria-label={fa ? 'انتخاب اولویت' : 'Select priority'}
              className={cn('card-picker', 'card-priority-picker')}
              style={panelStyle}
              onKeyDown={popup.onKeyDown}
            >
              <ul className="card-picker-list">
                {cardPriorities.map((value) => {
                  const pressed = value === displayPriority;
                  const text = fa ? taskPriorityConfig[value].fa : taskPriorityConfig[value].en;
                  return (
                    <li key={value}>
                      <button
                        type="button"
                        aria-pressed={pressed}
                        onClick={() => {
                          onChange(value);
                          setOpen(false);
                        }}
                      >
                        <PriorityChip priority={value} label={text} />
                        {pressed ? <CheckIcon className="ms-auto size-4 text-primary" /> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </OverlayPortal>
        ) : null}
      </div>
    </div>
  );
}
