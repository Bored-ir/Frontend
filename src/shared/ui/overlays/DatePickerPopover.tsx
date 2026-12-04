import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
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

export type DatePickerPopoverProps = Omit<DatePickerProps, 'className' | 'onChange'> & {
  trigger: ReactNode;
  onChange: (value: Date | null) => void | Promise<void>;
  onOpenChange?: (open: boolean) => void;
  label?: string;
  className?: string;
};

export function DatePickerPopover({
  trigger,
  value,
  onChange,
  calendar = 'gregory',
  label = calendar === 'persian' ? 'انتخاب تاریخ' : 'Pick a date',
  className,
  locale,
  dir = calendar === 'persian' ? 'rtl' : undefined,
  onOpenChange,
  disabled = false,
  ...pickerProps
}: DatePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const restoreAfterSave = useRef(false);
  const changeOpen = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (next) {
        setError('');
      }
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const triggerId = useId();
  const panelStyle = useAnchoredPanel(open, rootRef, panelRef, 'start', {
    allowAnchorOverlap: true,
  });
  const popup = usePopup(open, rootRef, panelRef, changeOpen, '[tabindex="0"]');
  useEffect(() => {
    if (open) {
      restoreAfterSave.current = false;
      return;
    }
    if (saving || disabled || !restoreAfterSave.current) return;
    const triggerButton =
      rootRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    if (triggerButton) {
      restoreAfterSave.current = false;
      triggerButton.focus({ preventScroll: true });
    }
  }, [open, saving, disabled]);

  const triggerProps: TriggerProps = {
    id: triggerId,
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    onClick: () => {
      if (!disabled) changeOpen(!open);
    },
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
    <div
      ref={rootRef}
      lang={locale ?? (calendar === 'persian' ? 'fa-IR' : undefined)}
      dir={dir}
      className={cn('relative inline-flex', className)}
    >
      {renderedTrigger}
      {open && typeof document !== 'undefined' ? (
        <OverlayPortal>
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            dir={dir}
            lang={locale}
            tabIndex={-1}
            aria-label={label}
            style={panelStyle}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') popup.onKeyDown(event);
            }}
          >
            <DatePicker
              {...pickerProps}
              disabled={disabled || saving}
              value={value}
              calendar={calendar}
              {...(locale ? { locale } : {})}
              {...(dir ? { dir } : {})}
              onChange={(next) => {
                if (busy.current || disabled) return;
                busy.current = true;
                setSaving(true);
                setError('');
                async function save() {
                  try {
                    const result = onChange(next);
                    if (result) {
                      await result;
                      restoreAfterSave.current = true;
                    }
                    popup.close();
                  } catch (failure) {
                    setError(
                      failure instanceof Error ? failure.message : 'Could not save the date.',
                    );
                  } finally {
                    busy.current = false;
                    setSaving(false);
                  }
                }
                void save();
              }}
            />
            {error && (
              <p
                role="alert"
                className="rounded-control bg-surface p-3 text-sm text-danger-foreground"
              >
                {error}
              </p>
            )}
          </div>
        </OverlayPortal>
      ) : null}
    </div>
  );
}
