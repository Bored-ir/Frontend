import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../../../shared/ui/primitives/Button';
import { XIcon } from '../../../../shared/ui/primitives/icons';
import { OverlayContainer } from '../../../../shared/ui/overlays/overlay-context';
import './card-details.css';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  getReturnFocus?: (() => HTMLElement | undefined) | undefined;
  closeLabel: string;
  headerActions?: ReactNode;
  cover?: ReactNode;
  children: ReactNode;
  lang?: string;
  dir?: 'ltr' | 'rtl';
};

/** Card-only overlay. Not the shared UI-kit Modal/SidePanel. */
export function CardDetailsShell({
  open,
  title,
  onClose,
  getReturnFocus,
  closeLabel,
  headerActions,
  cover,
  children,
  lang,
  dir,
}: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lang) dialog.lang = lang;
    if (dir) dialog.dir = dir;
    // Non-modal: board search/filters must stay usable while a card is open.
    if (!dialog.open) dialog.show();
    const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      const target = getReturnFocus?.() ?? previouslyFocused.current;
      if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    };
  }, [open, lang, dir, getReturnFocus]);

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') {
      // Nested popovers own Escape (including portaled pickers still mounted this tick).
      const nested =
        event.target instanceof Element
          ? event.target.closest(
              '.card-dates-popover, .card-picker, [role="listbox"], [role="menu"], [role="dialog"]',
            )
          : null;
      if (
        (nested && nested !== event.currentTarget) ||
        document.querySelector('.card-dates-popover, .card-picker, [role="listbox"], [role="menu"]')
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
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

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className="card-details-dialog"
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        // Non-modal shell: Escape is handled in onKeyDown so nested popovers can dismiss first.
        event.preventDefault();
      }}
    >
      <button
        type="button"
        className="card-details-backdrop"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <div ref={panelRef} className="card-details-panel" tabIndex={-1}>
        <OverlayContainer.Provider value={dialogRef}>
          {cover}
          <header className="card-details-topbar">
            <h2 id={titleId} className="card-details-sr-title">
              {title}
            </h2>
            <div className="card-details-topbar-actions">{headerActions}</div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={closeLabel}
              className="card-details-close"
              onClick={onClose}
            >
              <XIcon />
            </Button>
          </header>
          <div className="card-details-content">{children}</div>
        </OverlayContainer.Provider>
      </div>
    </dialog>,
    document.body,
  );
}
