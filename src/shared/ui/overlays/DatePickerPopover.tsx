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
import { DatePicker, type DatePickerProps } from './DatePicker';
import { useAnchoredPanel } from './useAnchoredPanel';
import { OverlayPortal } from './OverlayPortal';
import { usePopup } from './usePopup';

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
  locale?: DatePickerProps['locale'];
  weekStartsOn?: DatePickerProps['weekStartsOn'];
  labels?: DatePickerProps['labels'];
};

export function DatePickerPopover({
  trigger,
  value,
  onChange,
  label = 'Pick a date',
  className,
  locale,
  weekStartsOn,
  labels,
}: DatePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const triggerId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start');
  const popup = usePopup(open, rootRef, panelRef, setOpen, '[tabindex="0"]');

  const triggerProps: TriggerProps = {
    id: triggerId,
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    onClick: () => setOpen((current) => !current),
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
            style={panelStyle}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') popup.onKeyDown(event);
            }}
          >
            <DatePicker
              value={value}
              {...(locale ? { locale } : {})}
              {...(weekStartsOn !== undefined ? { weekStartsOn } : {})}
              {...(labels ? { labels } : {})}
              onChange={(next) => {
                onChange(next);
                popup.close();
              }}
            />
          </div>
        </OverlayPortal>
      ) : null}
    </div>
  );
}
