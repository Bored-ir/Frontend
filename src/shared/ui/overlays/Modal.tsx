import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '../../lib/cn';
import { glassPanelStrongClass, type UiSurface } from '../glass';
import { Button } from '../primitives/Button';
import { XIcon } from '../primitives/icons';
import { OverlayContainer } from './overlay-context';

export type ModalSize = 'small' | 'standard' | 'large' | 'xl';

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  icon?: ReactNode;
  tone?: 'default' | 'danger' | 'success' | 'info';
  /** small 400, standard 480, large 720 — max-width only; height is content-driven */
  size?: ModalSize;
  surface?: UiSurface;
  className?: string;
  classNames?: { header?: string; body?: string; closeButton?: string };
  placement?: 'center' | 'end';
  header?: ReactNode;
  closeLabel?: string;
};

const toneIconWrap: Record<NonNullable<ModalProps['tone']>, string> = {
  default: 'bg-primary-soft text-primary-foreground',
  danger: 'bg-danger-soft text-danger-foreground',
  success: 'bg-success-soft text-success-foreground',
  info: 'bg-info-soft text-info-foreground',
};

const sizeClass: Record<ModalSize, string> = {
  small: 'max-w-modal-sm',
  standard: 'max-w-modal',
  large: 'max-w-modal-lg',
  xl: 'max-w-modal-xl',
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  icon,
  tone = 'default',
  size = 'standard',
  surface = 'solid',
  className,
  classNames = {},
  placement = 'center',
  header,
  closeLabel = 'Close dialog',
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.dir = previouslyFocused.current
      ? getComputedStyle(previouslyFocused.current).direction
      : 'ltr';
    dialog.lang =
      previouslyFocused.current?.closest<HTMLElement>('[lang]')?.lang ??
      document.documentElement.lang;
    dialog.showModal();
    const panel = panelRef.current;
    const focusables = panel?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    // Native modality makes the background inert; wrap Tab before focus reaches browser chrome.
    if (event.key === 'Tab') {
      const entries = [
        ...(dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]',
        ) ?? []),
      ].filter((node) => node.tabIndex >= 0 && node.getClientRects().length > 0);
      const first = entries[0];
      const last = entries.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  }

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      data-theme={document.documentElement.dataset.theme}
      data-profile-theme={document.documentElement.dataset.profileTheme}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={cn(
        'fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none items-end justify-center overflow-hidden border-0 bg-transparent p-4 text-text open:flex backdrop:bg-overlay sm:items-center',
        placement === 'end' && 'justify-end p-0 sm:items-stretch',
      )}
    >
      <button
        type="button"
        aria-label="Close dialog overlay"
        tabIndex={-1}
        className="absolute inset-0"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex w-full flex-col overflow-hidden',
          placement === 'end'
            ? 'h-dvh max-h-dvh rounded-none'
            : 'h-auto max-h-[calc(100dvh-2rem)] rounded-modal',
          surface === 'glass' ? glassPanelStrongClass : 'border border-border bg-surface shadow-lg',
          sizeClass[size],
          className,
        )}
      >
        <OverlayContainer.Provider value={dialogRef}>
          <div
            className={cn(
              'flex shrink-0 items-start justify-between gap-3 px-modal py-4',
              surface === 'glass' ? 'border-b border-glass-border' : 'border-b border-border',
              classNames.header,
            )}
          >
            {header ? (
              <>
                <h2 id={titleId} className="sr-only">
                  {title}
                </h2>
                {description && (
                  <p id={descriptionId} className="sr-only">
                    {description}
                  </p>
                )}
                <div className="flex min-w-0 flex-1 items-center gap-2">{header}</div>
              </>
            ) : (
              <div
                className={cn(
                  'flex min-w-0 items-start gap-3',
                  icon ? 'flex-col sm:flex-row' : undefined,
                )}
              >
                {icon ? (
                  <span
                    className={cn(
                      'inline-flex size-11 shrink-0 items-center justify-center rounded-full',
                      toneIconWrap[tone],
                    )}
                  >
                    {icon}
                  </span>
                ) : null}
                <div className="min-w-0 space-y-1">
                  <h2 id={titleId} className="text-base font-semibold text-text">
                    {title}
                  </h2>
                  {description ? (
                    <p
                      id={descriptionId}
                      className="text-sm text-text-muted [overflow-wrap:anywhere]"
                    >
                      {description}
                    </p>
                  ) : null}
                </div>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={closeLabel}
              onClick={onClose}
              className={cn('shrink-0', classNames.closeButton)}
            >
              <XIcon className="size-4" />
            </Button>
          </div>

          {children ? (
            <div
              className={cn(
                'min-h-0 flex-1 space-y-3 overflow-y-auto px-modal py-4',
                classNames.body,
              )}
            >
              {children}
            </div>
          ) : null}

          {footer ? (
            <div
              className={cn(
                'flex shrink-0 flex-wrap justify-end gap-2 px-modal py-4',
                surface === 'glass' ? 'border-t border-glass-border' : 'border-t border-border',
              )}
            >
              {footer}
            </div>
          ) : null}
        </OverlayContainer.Provider>
      </div>
    </dialog>,
    document.body,
  );
}
