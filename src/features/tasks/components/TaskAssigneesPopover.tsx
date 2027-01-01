import { useId, useRef, useState } from 'react';
import { OverlayPortal } from '../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../shared/ui/overlays/usePopup';
import { Button } from '../../../shared/ui/primitives/Button';
import { ChevronDownIcon } from '../../../shared/ui/primitives/icons';
import { glassPanelStrongClass, type UiSurface } from '../../../shared/ui/glass';
import { MemberAvatar } from '../../profile/profile';
import { TaskAssignmentRoster } from './TaskAssignmentRoster';
import type { TaskAssignmentRoster as Roster } from '../types/task-types';

export function TaskAssigneesPopover({
  roster,
  assignees,
  locale,
  onChange,
  disabled = false,
  surface = 'glass',
  showAvatar = true,
  wrapNames = false,
  triggerClassName,
  panelClassName,
}: {
  roster: Roster;
  assignees: Array<{
    id: string;
    name: string;
    avatarColor?: string;
    avatarTextColor?: string;
  }>;
  locale: 'en' | 'fa';
  onChange?: ((ids: string[]) => void | Promise<void>) | undefined;
  disabled?: boolean;
  surface?: UiSurface;
  showAvatar?: boolean;
  wrapNames?: boolean;
  triggerClassName?: string;
  panelClassName?: string;
}) {
  const panelId = useId();
  const namesId = useId();
  const saving = useRef(false);
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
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
  const members = [
    ...roster.members,
    ...assignees
      .filter((person) => !roster.members.some((member) => member.id === person.id))
      .map((person) => ({ ...person, role: '' })),
  ];
  const changed =
    selection.length !== assignees.length ||
    selection.some((id) => !assignees.some((person) => person.id === id));
  const editable = Boolean(onChange) || pending;
  async function save(ids: string[]) {
    if (!onChange || saving.current || disabled) return;
    saving.current = true;
    setPending(true);
    setError('');
    try {
      await onChange(ids);
      popup.close();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : fa
            ? 'ذخیرهٔ مسئول‌ها انجام نشد.'
            : 'Could not save assignees.',
      );
    } finally {
      saving.current = false;
      setPending(false);
    }
  }
  return (
    <div ref={root} className="task-assignees-popover">
      <Button
        variant="outline"
        surface={surface}
        className={triggerClassName}
        disabled={disabled}
        aria-label={fa ? 'مشاهدهٔ مسئول‌ها' : 'View assignees'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-describedby={namesId}
        onClick={() => {
          if (!open) {
            setSelection(assignees.map((person) => person.id));
            setError('');
          }
          setOpen(!open);
        }}
      >
        {showAvatar && (
          <MemberAvatar
            userId={assignees[0]?.id}
            name={assignees[0]?.name ?? '?'}
            size="sm"
            link={false}
            {...(assignees[0] ?? {})}
          />
        )}
        <span
          id={namesId}
          title={names}
          className={`task-assignees-value${wrapNames ? ' whitespace-normal break-words text-start' : ''}`}
        >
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
            className={`task-roster-panel ${glassPanelStrongClass}${panelClassName ? ` ${panelClassName}` : ''}`}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') popup.onKeyDown(event);
            }}
          >
            <TaskAssignmentRoster
              roster={roster}
              members={members}
              selection={selection}
              locale={locale}
              disabled={disabled || pending}
              onToggle={
                editable
                  ? (id, selected) =>
                      setSelection((ids) =>
                        selected ? [...ids, id] : ids.filter((selectedId) => selectedId !== id),
                      )
                  : undefined
              }
            />
            {error && (
              <p role="alert" className="text-sm text-danger-foreground">
                {error}
              </p>
            )}
            {editable && (
              <div className="mt-3 flex items-center gap-2">
                <Button
                  size="sm"
                  className="min-w-0 flex-1"
                  disabled={disabled || pending || roster.status !== 'ready' || !changed}
                  surface={surface}
                  onClick={() => void save(selection)}
                >
                  {fa ? 'اعمال مسئول‌ها' : 'Apply assignees'}
                </Button>
                <Button
                  size="sm"
                  className="min-w-0 flex-1"
                  disabled={disabled || pending || assignees.length === 0}
                  variant="outline"
                  surface={surface}
                  onClick={() => void save([])}
                >
                  {fa ? 'حذف همهٔ مسئول‌ها' : 'Clear assignees'}
                </Button>
              </div>
            )}
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
