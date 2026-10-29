import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cn } from '../../lib/cn';

export type DropdownItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
};

export type DropdownMenuProps = {
  trigger: ReactNode;
  items: DropdownItem[];
  align?: 'start' | 'end';
  label: string;
  className?: string;
};

type TriggerProps = {
  id: string;
  'aria-haspopup': 'menu';
  'aria-expanded': boolean;
  'aria-controls'?: string;
  'aria-label': string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
};

export function DropdownMenu({
  trigger,
  items,
  align = 'end',
  label,
  className,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: globalThis.MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const enabled = items.filter((item) => !item.disabled);
    const activeId = document.activeElement?.getAttribute('data-dropdown-item');
    const index = enabled.findIndex((item) => item.id === activeId);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = enabled[(index + 1) % enabled.length];
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-dropdown-item="${next?.id}"]`)
        ?.focus();
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const next = enabled[(index - 1 + enabled.length) % enabled.length];
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-dropdown-item="${next?.id}"]`)
        ?.focus();
    }
    if (event.key === 'Home') {
      event.preventDefault();
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-dropdown-item="${enabled[0]?.id}"]`)
        ?.focus();
    }
    if (event.key === 'End') {
      event.preventDefault();
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-dropdown-item="${enabled.at(-1)?.id}"]`)
        ?.focus();
    }
  }

  const triggerProps: TriggerProps = {
    id: triggerId,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-label': label,
    onClick: () => setOpen((value) => !value),
  };
  if (open) triggerProps['aria-controls'] = menuId;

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
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={onMenuKeyDown}
          className={cn(
            'absolute top-full z-40 mt-2 min-w-48 rounded-lg border border-border bg-surface p-1 shadow-md',
            align === 'end' ? 'end-0' : 'start-0',
          )}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              data-dropdown-item={item.id}
              disabled={item.disabled}
              onClick={() => {
                item.onSelect?.();
                setOpen(false);
              }}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-sm transition-colors',
                'focus-visible:bg-surface-2 focus-visible:outline-none',
                item.danger ? 'text-danger hover:bg-danger-soft' : 'text-text hover:bg-surface-2',
                item.disabled && 'cursor-not-allowed opacity-50',
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
