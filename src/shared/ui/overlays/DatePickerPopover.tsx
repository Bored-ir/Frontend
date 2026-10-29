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
import { createPortal } from 'react-dom';

import { cn } from '../../lib/cn';
import { DatePicker } from './DatePicker';
import { useAnchoredPanel } from './useAnchoredPanel';

type TriggerProps = {
  id: string;
  'aria-haspopup': 'dialog';
  'aria-expanded': boolean;
  'aria-controls'?: string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
};

export type DatePickerPopoverProps = {
  trigger: ReactNode;
  value: Date | null;
  onChange: (value: Date | null) => void;
  label?: string;
  className?: string;
};

export function DatePickerPopover({
  trigger,
  value,
  onChange,
  label = 'Pick a date',
  className,
}: DatePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const triggerId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, 'start');

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: globalThis.MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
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

  const triggerProps: TriggerProps = {
    id: triggerId,
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    onClick: () => setOpen((current) => !current),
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
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={panelRef}
              id={panelId}
              role="dialog"
              aria-label={label}
              style={panelStyle}
            >
              <DatePicker
                value={value}
                onChange={(next) => {
                  onChange(next);
                  if (next) setOpen(false);
                }}
              />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
