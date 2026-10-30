import {
  cloneElement,
  isValidElement,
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
import { useAnchoredPanel } from './useAnchoredPanel';
import { OverlayPortal } from './OverlayPortal';
import { usePopup } from './usePopup';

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
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const triggerId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'end');
  const popup = usePopup(open, rootRef, panelRef, setOpen, 'input');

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

  const renderedTrigger = isValidElement(trigger) ? (
    cloneElement(trigger as ReactElement<TriggerProps>, {
      ...triggerProps,
      onClick: (event: MouseEvent<HTMLElement>) => {
        (trigger as ReactElement<TriggerProps>).props.onClick?.(event);
        triggerProps.onClick(event);
      },
    })
  ) : (
    <button type="button" {...triggerProps} className="inline-flex">
      {trigger}
    </button>
  );

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      {renderedTrigger}
      {open && typeof document !== 'undefined' ? (
        <OverlayPortal>
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            tabIndex={-1}
            aria-label={label}
            onKeyDown={popup.onKeyDown}
            style={panelStyle}
            className="w-64 rounded-xl border border-border bg-surface p-3 shadow-md"
          >
            <p className="mb-2 text-sm font-semibold text-text">{label}</p>
            <SearchInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people"
              aria-label="Search people"
            />
            <ul className="mt-2 max-h-48 space-y-1 overflow-auto">
              {filtered.length === 0 ? (
                <li className="px-2 py-3 text-sm text-text-muted">No matches</li>
              ) : (
                filtered.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-start text-sm hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
                      onClick={() => {
                        onSelect(person);
                        popup.close();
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
        </OverlayPortal>
      ) : null}
    </div>
  );
}
