import { useId, useRef, useState, type MouseEvent } from 'react';
import { cn } from '../../../../shared/lib/cn';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
import { Avatar } from '../../../../shared/ui/primitives/Avatar';
import { SearchInput } from '../../../../shared/ui/primitives/Input';
import { CheckIcon, PlusIcon } from '../../../../shared/ui/primitives/icons';
import { MemberAvatar, mergeMemberAvatarColors } from '../../../profile/profile';
import type { TaskAssignmentRoster, TaskPerson } from '../../types/task-types';

export function CardMembers({
  people,
  memberIds,
  locale,
  readOnly,
  mutationPending,
  onChange,
  roster,
}: {
  people: TaskPerson[];
  memberIds: string[];
  locale: 'en' | 'fa';
  readOnly?: boolean;
  mutationPending: boolean;
  onChange: (memberIds: string[]) => void | Promise<void>;
  roster?: TaskAssignmentRoster;
}) {
  const fa = locale === 'fa';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const pending = saving || mutationPending;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen, 'input');
  const directory = (() => {
    const byId = new Map<string, TaskPerson>();
    for (const person of people) byId.set(person.id, person);
    for (const member of roster?.members ?? []) {
      const existing = byId.get(member.id);
      const src = member.src ?? existing?.src;
      byId.set(member.id, {
        id: member.id,
        backendId: existing?.backendId ?? Number(member.id),
        name: member.name,
        ...(src ? { src } : {}),
        ...mergeMemberAvatarColors(existing, member),
      });
    }
    return [...byId.values()];
  })();
  const selected = directory.filter((person) => memberIds.includes(person.id));
  const filtered = directory.filter((person) =>
    person.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function toggle(event: MouseEvent<HTMLButtonElement>) {
    if (readOnly || pending || busy.current) return;
    const id = event.currentTarget.value;
    busy.current = true;
    panelRef.current?.focus({ preventScroll: true });
    setSaving(true);
    setError('');
    try {
      await onChange(
        memberIds.includes(id) ? memberIds.filter((item) => item !== id) : [...memberIds, id],
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : fa
            ? 'ذخیرهٔ اعضا انجام نشد.'
            : 'Could not save members.',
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
        {selected.map((person) =>
          roster ? (
            <MemberAvatar key={person.id} userId={person.id} size="sm" {...person} />
          ) : (
            <Avatar
              key={person.id}
              name={person.name}
              size="sm"
              {...(person.src ? { src: person.src } : {})}
            />
          ),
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
              aria-label={fa ? 'افزودن عضو' : 'Add member'}
              onClick={() => {
                if (pending && !open) return;
                setQuery('');
                setError('');
                setOpen((value) => {
                  const next = !value;
                  if (
                    next &&
                    roster &&
                    roster.members.length === 0 &&
                    roster.status !== 'loading'
                  ) {
                    roster.onRetry();
                  }
                  return next;
                });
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
                  className={cn('card-picker')}
                  style={panelStyle}
                  onKeyDown={popup.onKeyDown}
                >
                  <SearchInput
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={fa ? 'جست‌وجوی اعضا' : 'Search members'}
                    aria-label={fa ? 'جست‌وجوی اعضا' : 'Search members'}
                  />
                  <ul className="card-picker-list">
                    {roster?.status === 'loading' && directory.length === 0 ? (
                      <li className="px-2 py-3 text-sm text-text-muted">
                        {fa ? 'در حال بارگذاری اعضا…' : 'Loading members…'}
                      </li>
                    ) : roster?.status === 'error' && directory.length === 0 ? (
                      <li className="px-2 py-3 text-sm text-text-muted">
                        {fa ? 'بارگذاری اعضا ممکن نشد.' : 'Could not load members.'}
                        <button
                          type="button"
                          className="ms-2 underline"
                          onClick={() => roster.onRetry()}
                        >
                          {fa ? 'تلاش دوباره' : 'Retry'}
                        </button>
                      </li>
                    ) : filtered.length === 0 ? (
                      <li className="px-2 py-3 text-sm text-text-muted">
                        {fa ? 'موردی یافت نشد.' : 'No matches.'}
                      </li>
                    ) : (
                      filtered.map((person) => {
                        const pressed = memberIds.includes(person.id);
                        return (
                          <li key={person.id}>
                            <button
                              type="button"
                              aria-pressed={pressed}
                              disabled={pending}
                              value={person.id}
                              onClick={toggle}
                            >
                              {roster ? (
                                <MemberAvatar
                                  userId={person.id}
                                  size="sm"
                                  link={false}
                                  {...person}
                                />
                              ) : (
                                <Avatar
                                  name={person.name}
                                  size="sm"
                                  {...(person.src ? { src: person.src } : {})}
                                />
                              )}
                              <span className="min-w-0 flex-1 truncate">{person.name}</span>
                              {pressed ? <CheckIcon className="size-4 text-primary" /> : null}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                  {error && (
                    <p role="alert" className="mt-2 text-xs text-danger">
                      {error}
                    </p>
                  )}
                </div>
              </OverlayPortal>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
