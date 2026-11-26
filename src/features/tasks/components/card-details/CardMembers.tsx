import { useId, useRef, useState } from 'react';
import { cn } from '../../../../shared/lib/cn';
import { OverlayPortal } from '../../../../shared/ui/overlays/OverlayPortal';
import { useAnchoredPanel } from '../../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../../shared/ui/overlays/usePopup';
import { Avatar } from '../../../../shared/ui/primitives/Avatar';
import { SearchInput } from '../../../../shared/ui/primitives/Input';
import { CheckIcon, PlusIcon } from '../../../../shared/ui/primitives/icons';
import type { TaskPerson } from '../../types/task-types';

export function CardMembers({
  people,
  memberIds,
  locale,
  readOnly,
  onChange,
}: {
  people: TaskPerson[];
  memberIds: string[];
  locale: 'en' | 'fa';
  readOnly?: boolean;
  onChange: (memberIds: string[]) => void;
}) {
  const fa = locale === 'fa';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen, 'input');
  const selected = people.filter((person) => memberIds.includes(person.id));
  const filtered = people.filter((person) =>
    person.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  function toggle(id: string) {
    if (readOnly) return;
    onChange(memberIds.includes(id) ? memberIds.filter((item) => item !== id) : [...memberIds, id]);
  }

  return (
    <div className="card-details-meta-block">
      <span>{fa ? 'اعضا' : 'Members'}</span>
      <div className="card-members-row">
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
              onClick={() => setOpen((value) => !value)}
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
                    {filtered.length === 0 ? (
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
                              onClick={() => toggle(person.id)}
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
                </div>
              </OverlayPortal>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
