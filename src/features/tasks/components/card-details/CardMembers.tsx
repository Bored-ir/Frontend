import { useId, useRef, useState } from 'react';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
import { Button } from '../../../../shared/ui/primitives/Button';
import { Avatar } from '../../../../shared/ui/primitives/Avatar';
import { SearchInput } from '../../../../shared/ui/primitives/Input';
import { CheckIcon, PlusIcon } from '../../../../shared/ui/primitives/icons';
import type { TaskAssignmentRoster, TaskPerson } from '../../types/task-types';

export function CardMembers({
  people,
  memberIds,
  locale,
  readOnly,
  roster,
  pending = false,
  onChange,
}: {
  people: TaskPerson[];
  memberIds: string[];
  locale: 'en' | 'fa';
  readOnly?: boolean;
  roster?: TaskAssignmentRoster | undefined;
  pending?: boolean;
  onChange: (memberIds: string[]) => void | Promise<void>;
}) {
  const fa = locale === 'fa';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen, 'input');
  const available = new Map(
    [...people, ...(roster?.members ?? [])].map((person) => [person.id, person]),
  );
  const selected = memberIds.flatMap((id) => available.get(id) ?? []);
  // Existing assignments can outlive a membership in the current board roster.
  const choices = roster
    ? [...new Map([...roster.members, ...selected].map((person) => [person.id, person])).values()]
    : people;
  const filtered = choices.filter((person) =>
    person.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const rosterReady = !roster || roster.status === 'ready';
  const changed =
    selection.length !== memberIds.length || selection.some((id) => !memberIds.includes(id));

  async function save() {
    if (readOnly || pending || !rosterReady || !changed || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await onChange(selection);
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
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'اعضا' : 'Members'}</span>
      <div className="card-members-row">
        {selected.length === 0 && (
          <span className="sr-only">{fa ? 'بدون مسئول' : 'Unassigned'}</span>
        )}
        {selected.map((person) => (
          <Avatar
            key={person.id}
            name={person.name}
            size="sm"
            {...(person.src ? { src: person.src } : {})}
          />
        ))}
        {!readOnly && (
          <div ref={rootRef} className="relative inline-flex">
            <button
              type="button"
              className="card-meta-add"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              aria-label={fa ? 'افزودن عضو' : 'Add member'}
              onClick={() => {
                if (pending || saving) return;
                if (!open) {
                  setSelection(memberIds);
                  setQuery('');
                  setError('');
                }
                setOpen(!open);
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
                  aria-label={fa ? 'انتخاب اعضا' : 'Select members'}
                  className="card-picker"
                  style={panelStyle}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') popup.onKeyDown(event);
                  }}
                >
                  <SearchInput
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={fa ? 'جست‌وجوی اعضا' : 'Search members'}
                    aria-label={fa ? 'جست‌وجوی اعضا' : 'Search members'}
                  />
                  {roster?.status === 'loading' && (
                    <p role="status">{fa ? 'در حال دریافت اعضا…' : 'Loading board members…'}</p>
                  )}
                  {roster?.status === 'error' && (
                    <p role="alert">
                      {fa ? 'دریافت اعضای برد انجام نشد.' : 'Could not load board members.'}{' '}
                      <Button size="sm" onClick={roster.onRetry}>
                        {fa ? 'تلاش دوباره' : 'Retry members'}
                      </Button>
                    </p>
                  )}
                  {rosterReady && (
                    <ul className="card-picker-list">
                      {filtered.length === 0 ? (
                        <li className="px-2 py-3 text-sm text-text-muted">
                          {fa ? 'موردی یافت نشد.' : 'No matches.'}
                        </li>
                      ) : (
                        filtered.map((person) => {
                          const pressed = selection.includes(person.id);
                          return (
                            <li key={person.id}>
                              <button
                                type="button"
                                aria-pressed={pressed}
                                aria-label={person.name}
                                disabled={saving || pending}
                                onClick={() =>
                                  setSelection((ids) =>
                                    pressed
                                      ? ids.filter((id) => id !== person.id)
                                      : [...ids, person.id],
                                  )
                                }
                              >
                                <Avatar
                                  name={person.name}
                                  size="sm"
                                  {...(person.src ? { src: person.src } : {})}
                                />
                                <span className="min-w-0 flex-1 truncate">{person.name}</span>
                                {pressed ? <CheckIcon className="size-4 text-primary" /> : null}
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  )}
                  {error && (
                    <p role="alert" className="text-sm text-danger-foreground">
                      {error}
                    </p>
                  )}
                  <Button
                    size="sm"
                    className="mt-2"
                    disabled={!rosterReady || !changed || saving || pending}
                    onClick={() => void save()}
                  >
                    {fa ? 'اعمال مسئول‌ها' : 'Apply assignees'}
                  </Button>
                </div>
              </OverlayPortal>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
