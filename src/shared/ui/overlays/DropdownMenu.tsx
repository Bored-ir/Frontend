import {
  cloneElement,
  isValidElement,
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '../../lib/cn';
import { CheckIcon } from '../primitives/icons';
import { OverlayPortal } from './OverlayPortal';
import { useAnchoredPanel } from './useAnchoredPanel';
import { usePopup } from './usePopup';

export type DropdownItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  checked?: boolean;
  onSelect?: () => void;
  children?: DropdownItem[];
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
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};
const enabledMenuItem = '[role^="menuitem"]:not(:disabled)';

export function DropdownMenu({
  trigger,
  items,
  align = 'end',
  label,
  className,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [entry, setEntry] = useState<'first' | 'last'>('first');
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, align);
  const setPopupOpen = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (!nextOpen) setOpenSubmenu(null);
    },
    [setOpen],
  );
  const popup = usePopup(
    open,
    rootRef,
    panelRef,
    setPopupOpen,
    entry === 'last' ? '[data-menu-last]' : enabledMenuItem,
  );

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    popup.onKeyDown(event);
    const entries = [...(panelRef.current?.querySelectorAll<HTMLElement>(enabledMenuItem) ?? [])];
    const index = entries.findIndex((item) => item === document.activeElement);
    let next: number | undefined;
    if (event.key === 'ArrowDown') next = (index + 1) % entries.length;
    if (event.key === 'ArrowUp') next = (index - 1 + entries.length) % entries.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = entries.length - 1;
    if (event.key.length === 1 && event.key !== ' ') {
      next = entries.findIndex(
        (item, i) =>
          i > index &&
          item.textContent?.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
      );
      if (next < 0)
        next = entries.findIndex((item) =>
          item.textContent?.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
        );
    }
    if (next !== undefined) {
      event.preventDefault();
      entries[next]?.focus();
    }
  }
  const triggerProps: TriggerProps = {
    id: triggerId,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-label': label,
    onClick: () => {
      setEntry('first');
      setPopupOpen(!open);
    },
    onKeyDown: (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setEntry(event.key === 'ArrowUp' ? 'last' : 'first');
        setOpen(true);
      }
    },
  };
  if (open) triggerProps['aria-controls'] = menuId;
  const renderedTrigger = isValidElement(trigger) ? (
    cloneElement(trigger as ReactElement<TriggerProps>, {
      ...triggerProps,
      onClick: (event: MouseEvent<HTMLElement>) => {
        (trigger as ReactElement<TriggerProps>).props.onClick?.(event);
        if (!event.defaultPrevented) triggerProps.onClick(event);
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        (trigger as ReactElement<TriggerProps>).props.onKeyDown?.(event);
        if (!event.defaultPrevented) triggerProps.onKeyDown(event);
      },
    })
  ) : (
    <button type="button" {...triggerProps}>
      {trigger}
    </button>
  );
  const lastEnabled = items
    .flatMap((item) => (item.children?.length ? item.children : [item]))
    .filter((item) => !item.disabled)
    .at(-1)?.id;
  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      {renderedTrigger}
      {open ? (
        <OverlayPortal>
          <div
            ref={panelRef}
            id={menuId}
            role="menu"
            tabIndex={-1}
            aria-labelledby={triggerId}
            onKeyDown={onMenuKeyDown}
            style={panelStyle}
            className="z-[80] min-w-48 rounded-lg border border-border bg-surface p-1 shadow-md"
          >
            {items.map((item) => (
              <div key={item.id}>
                <button
                  type="button"
                  role={
                    item.children?.length
                      ? 'menuitem'
                      : item.checked === undefined
                        ? 'menuitem'
                        : 'menuitemradio'
                  }
                  aria-haspopup={item.children?.length ? 'menu' : undefined}
                  aria-expanded={item.children?.length ? openSubmenu === item.id : undefined}
                  aria-checked={item.children?.length ? undefined : item.checked}
                  tabIndex={-1}
                  disabled={item.disabled}
                  data-menu-last={
                    !item.children?.length && item.id === lastEnabled ? '' : undefined
                  }
                  onClick={() => {
                    if (item.children?.length) {
                      setOpenSubmenu((current) => (current === item.id ? null : item.id));
                      return;
                    }
                    item.onSelect?.();
                    popup.close();
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-sm focus-visible:bg-surface-2 focus-visible:outline-none',
                    item.danger
                      ? 'text-danger-foreground hover:bg-danger-soft'
                      : 'text-text hover:bg-surface-2',
                    item.disabled && 'cursor-not-allowed opacity-50',
                  )}
                >
                  {item.icon}
                  <span className="min-w-0 [overflow-wrap:anywhere]" dir="auto">
                    {item.label}
                  </span>
                  {item.checked && (
                    <CheckIcon className="ms-auto size-4 shrink-0 text-warning-foreground" />
                  )}
                  {item.children?.length ? (
                    <span className="ms-auto" aria-hidden="true">
                      ›
                    </span>
                  ) : null}
                </button>
                {item.children?.length && openSubmenu === item.id ? (
                  <div
                    role="menu"
                    aria-label={item.label}
                    className="ms-3 border-s border-border ps-1"
                  >
                    {item.children.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        role={child.checked === undefined ? 'menuitem' : 'menuitemradio'}
                        aria-checked={child.checked}
                        tabIndex={-1}
                        disabled={child.disabled}
                        data-menu-last={child.id === lastEnabled ? '' : undefined}
                        onClick={() => {
                          child.onSelect?.();
                          popup.close();
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-sm text-text hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
                      >
                        {child.icon}
                        <span className="min-w-0 [overflow-wrap:anywhere]" dir="auto">
                          {child.label}
                        </span>
                        {child.checked && (
                          <CheckIcon className="ms-auto size-4 shrink-0 text-warning-foreground" />
                        )}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </OverlayPortal>
      ) : null}
    </div>
  );
}
