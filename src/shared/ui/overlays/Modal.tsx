import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '../../lib/cn';
import { glassPanelStrongClass, type UiSurface } from '../glass';
import { Button } from '../primitives/Button';
import { XIcon } from '../primitives/icons';

export type ModalSize = 'small' | 'standard' | 'large';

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
};

const toneIconWrap: Record<NonNullable<ModalProps['tone']>, string> = {
  default: 'bg-primary-soft text-primary',
  danger: 'bg-danger-soft text-danger',
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
};

const sizeClass: Record<ModalSize, string> = {
  small: 'max-w-modal-sm',
  standard: 'max-w-modal',
  large: 'max-w-modal-lg',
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
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusables = panel?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== 'Tab' || !panelRef.current) return;
    const focusables = [
      ...panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((node) => !node.hasAttribute('disabled') && node.tabIndex !== -1);

    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables.at(-1);
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close dialog overlay"
        className="absolute inset-0 bg-overlay"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cn(
          'relative z-10 flex w-[calc(100%-2rem)] flex-col overflow-hidden rounded-modal',
          'h-auto max-h-[calc(100dvh-2rem)]',
          surface === 'glass'
            ? cn(glassPanelStrongClass, 'rounded-glass')
            : 'border border-border bg-surface shadow-lg',
          sizeClass[size],
          className,
        )}
      >
        <div
          className={cn(
            'flex shrink-0 items-start justify-between gap-3 px-modal py-4',
            surface === 'glass' ? 'border-b border-glass-border' : 'border-b border-border',
          )}
        >
          <div
            className={cn('flex min-w-0 items-start gap-3', icon ? 'flex-col sm:flex-row' : undefined)}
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
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close dialog"
            onClick={onClose}
            className="shrink-0"
          >
            <XIcon className="size-4" />
          </Button>
        </div>

        {children ? (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-modal py-4">{children}</div>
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
      </div>
    </div>,
    document.body,
  );
}
