import { useId, useRef, useState } from 'react';
import { cn } from '../../../../shared/lib/cn';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
import { PlusIcon, CheckIcon } from '../../../../shared/ui/primitives/icons';

const CARD_ESTIMATE_OPTIONS = [1, 2, 3, 5, 8] as const;

export function CardEstimate({
  points,
  locale,
  readOnly,
  onChange,
}: {
  points: number | null;
  locale: 'en' | 'fa';
  readOnly?: boolean;
  onChange: (points: number | null) => void;
}) {
  const fa = locale === 'fa';
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen);
  const hasPoints = points !== null && points !== undefined;
  const optionSelected = CARD_ESTIMATE_OPTIONS.find((value) => value === points);

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'برآورد' : 'Estimate'}</span>
      <div ref={rootRef} className="card-meta-values">
        {hasPoints ? (
          readOnly ? (
            <span className="card-estimate-badge">{points}</span>
          ) : (
            <button
              type="button"
              className="card-meta-value-btn"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              aria-label={fa ? `برآورد: ${points}` : `Estimate: ${points}`}
              onClick={() => setOpen((value) => !value)}
            >
              <span className="card-estimate-badge">{points}</span>
            </button>
          )
        ) : readOnly ? (
          <span className="card-meta-empty">{fa ? '—' : '—'}</span>
        ) : (
          <button
            type="button"
            className="card-meta-add"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            aria-label={fa ? 'افزودن برآورد' : 'Add estimate'}
            onClick={() => setOpen((value) => !value)}
          >
            <PlusIcon />
          </button>
        )}
        {open && !readOnly && typeof document !== 'undefined' ? (
          <OverlayPortal>
            <div
              ref={panelRef}
              id={panelId}
              role="dialog"
              tabIndex={-1}
              aria-label={fa ? 'انتخاب برآورد' : 'Select estimate'}
              className={cn('card-picker')}
              style={panelStyle}
              onKeyDown={popup.onKeyDown}
            >
              <ul className="card-picker-list">
                {CARD_ESTIMATE_OPTIONS.map((value) => {
                  const pressed = value === optionSelected;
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
                        <span className="card-estimate-badge">{value}</span>
                        {pressed ? <CheckIcon className="ms-auto size-4 text-primary" /> : null}
                      </button>
                    </li>
                  );
                })}
                <li>
                  <button
                    type="button"
                    aria-pressed={!hasPoints}
                    onClick={() => {
                      onChange(null);
                      setOpen(false);
                    }}
                  >
                    <span className="text-sm text-text-muted">
                      {fa ? 'بدون برآورد' : 'No estimate'}
                    </span>
                    {!hasPoints ? <CheckIcon className="ms-auto size-4 text-primary" /> : null}
                  </button>
                </li>
              </ul>
            </div>
          </OverlayPortal>
        ) : null}
      </div>
    </div>
  );
}
