import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../../shared/lib/cn';
import { Button } from '../../../shared/ui/primitives/Button';
import { XIcon } from '../../../shared/ui/primitives/icons';
import { OverlayContainer } from '../../../shared/ui/overlays/overlay-context';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children?: ReactNode;
  footer?: ReactNode;
};

/** Feature-local dialog so Retrospective can localize its close control without changing Modal. */
export function RetrospectiveModal({ open, onClose, title, closeLabel, children, footer }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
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
    const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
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
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={cn(
        'fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none items-end justify-center overflow-hidden border-0 bg-transparent p-4 text-text open:flex backdrop:bg-overlay sm:items-center',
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
        className="relative z-10 flex h-auto max-h-[calc(100dvh-2rem)] w-full max-w-modal flex-col overflow-hidden rounded-modal border border-border bg-surface shadow-lg"
      >
        <OverlayContainer.Provider value={dialogRef}>
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-modal py-4">
            <div className="min-w-0 space-y-1">
              <h2 id={titleId} className="text-base font-semibold text-text">
                {title}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={closeLabel}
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
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border px-modal py-4">
              {footer}
            </div>
          ) : null}
        </OverlayContainer.Provider>
      </div>
    </dialog>,
    document.body,
  );
}
