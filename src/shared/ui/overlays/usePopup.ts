import { useEffect, type KeyboardEvent, type RefObject } from 'react';

export function usePopup(
  open: boolean,
  root: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
  setOpen: (open: boolean) => void,
  initialFocus = '[aria-selected="true"], button:not(:disabled), input:not(:disabled)',
) {
  function close(restoreFocus = true) {
    setOpen(false);
    if (restoreFocus) root.current?.querySelector<HTMLElement>('button')?.focus();
  }

  useEffect(() => {
    if (!open) return;
    (panel.current?.querySelector<HTMLElement>(initialFocus) ?? panel.current)?.focus();
    function outside(event: PointerEvent | FocusEvent) {
      if (!(event.target instanceof Node)) return;
      if (!root.current?.contains(event.target) && !panel.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open, root, panel, setOpen, initialFocus]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    if (event.key === 'Tab') close();
  }
  return { close, onKeyDown };
}
