import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cn } from '../../lib/cn';
import { Avatar } from '../primitives/Avatar';
import { SearchInput } from '../primitives/Input';

export type PopoverPerson = {
  id: string;
  name: string;
};

export type AssignPopoverProps = {
  trigger: ReactNode;
  people: PopoverPerson[];
  onSelect: (person: PopoverPerson) => void;
  label?: string;
  className?: string;
};

type TriggerProps = {
  id: string;
  'aria-haspopup': 'dialog';
  'aria-expanded': boolean;
  'aria-controls'?: string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
};

export function AssignPopover({
  trigger,
  people,
  onSelect,
  label = 'Assign to',
  className,
}: AssignPopoverProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const triggerId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: globalThis.MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const filtered = people.filter((person) =>
    person.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const triggerProps: TriggerProps = {
    id: triggerId,
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    onClick: () => setOpen((value) => !value),
  };
  if (open) triggerProps['aria-controls'] = panelId;

  const renderedTrigger = isValidElement(trigger)
    ? cloneElement(trigger as ReactElement<TriggerProps>, {
        ...triggerProps,
        onClick: (event: MouseEvent<HTMLElement>) => {
          (trigger as ReactElement<TriggerProps>).props.onClick?.(event);
          triggerProps.onClick(event);
        },
      })
    : (
        <button type="button" {...triggerProps} className="inline-flex">
          {trigger}
        </button>
      );

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      {renderedTrigger}
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label={label}
          className="absolute end-0 top-full z-40 mt-2 w-64 rounded-xl border border-border bg-surface p-3 shadow-md"
        >
          <p className="mb-2 text-sm font-semibold text-text">{label}</p>
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people"
            aria-label="Search people"
          />
          <ul className="mt-2 max-h-48 space-y-1 overflow-auto" role="listbox" aria-label={label}>
            {filtered.length === 0 ? (
              <li className="px-2 py-3 text-sm text-text-muted">No matches</li>
            ) : (
              filtered.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-start text-sm hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
                    onClick={() => {
                      onSelect(person);
                      setOpen(false);
                      setQuery('');
                    }}
                  >
                    <Avatar name={person.name} size="sm" />
                    {person.name}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
