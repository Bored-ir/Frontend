import { useId, useRef, useState } from 'react';
import { OverlayPortal } from '../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../shared/ui/overlays/usePopup';
import { Button } from '../../../shared/ui/primitives/Button';
import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { ChevronDownIcon } from '../../../shared/ui/primitives/icons';
import { glassPanelStrongClass, type UiSurface } from '../../../shared/ui/glass';
import { TaskAssignmentRoster } from './TaskAssignmentRoster';
import type { TaskAssignmentRoster as Roster } from '../types/task-types';

export function TaskAssigneesPopover({
  roster,
  assignees,
  locale,
  canClear,
  onClear,
  disabled = false,
  surface = 'glass',
}: {
  roster: Roster;
  assignees: Array<{ id: string; name: string }>;
  locale: 'en' | 'fa';
  canClear: boolean;
  onClear: () => void | Promise<void>;
  disabled?: boolean;
  surface?: UiSurface;
}) {
  const panelId = useId();
  const namesId = useId();
  const clearing = useRef(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const style = useAnchoredPanel(open, root, panel, 'start');
  const popup = usePopup(open, root, panel, setOpen);
  const fa = locale === 'fa';
  const label = fa ? 'اعضای برد' : 'Board members';
  const names =
    assignees.map((person) => person.name).join(', ') || (fa ? 'بدون مسئول' : 'Unassigned');
  return (
    <div ref={root} className="task-assignees-popover">
      <Button
        variant="outline"
        surface={surface}
        disabled={disabled}
        aria-label={fa ? 'مشاهدهٔ مسئول‌ها' : 'View assignees'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-describedby={namesId}
        onClick={() => setOpen(!open)}
      >
        <Avatar name={assignees[0]?.name ?? '?'} size="sm" />
        <span id={namesId} title={names} className="task-assignees-value">
          {names}
        </span>
        <ChevronDownIcon />
      </Button>
      {open && (
        <OverlayPortal>
          <div
            id={panelId}
            ref={panel}
            style={style}
            tabIndex={-1}
            role="dialog"
            aria-label={label}
            className={`task-roster-panel ${glassPanelStrongClass}`}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') popup.onKeyDown(event);
            }}
          >
            <TaskAssignmentRoster roster={roster} locale={locale} />
            {error && (
              <p role="alert" className="text-sm text-danger-foreground">
                {error}
              </p>
            )}
            <Button
              disabled={pending || !canClear || disabled}
              variant="outline"
              surface={surface}
              onClick={() => {
                if (clearing.current || !canClear) return;
                clearing.current = true;
                setPending(true);
                setError('');
                void Promise.resolve()
                  .then(onClear)
                  .then(() => popup.close())
                  .catch((failure: unknown) =>
                    setError(
                      failure instanceof Error ? failure.message : 'Could not clear assignees.',
                    ),
                  )
                  .finally(() => {
                    clearing.current = false;
                    setPending(false);
                  });
              }}
            >
              {fa ? 'حذف همهٔ مسئول‌ها' : 'Clear assignees'}
            </Button>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
