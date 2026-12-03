import { useCallback, useEffect, type KeyboardEvent, type RefObject } from 'react';

export function usePopup(
  open: boolean,
  root: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
  setOpen: (open: boolean) => void,
  initialFocus = '[aria-selected="true"], button:not(:disabled), input:not(:disabled)',
) {
  const close = useCallback(
    (restoreFocus = true) => {
      setOpen(false);
      if (restoreFocus) root.current?.querySelector<HTMLElement>('button')?.focus();
    },
    [root, setOpen],
  );

  useEffect(() => {
    if (!open) return;
    (panel.current?.querySelector<HTMLElement>(initialFocus) ?? panel.current)?.focus();
    function isInsidePopup(event: Event) {
      const path = event.composedPath();
      return (
        Boolean(root.current && path.includes(root.current)) ||
        Boolean(panel.current && path.includes(panel.current))
      );
    }
    function outside(event: Event) {
      if (!isInsidePopup(event)) setOpen(false);
    }
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    // Capture so nested dialog shells do not close on the same Escape.
    document.addEventListener('keydown', onEscape, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', onEscape, true);
    };
  }, [open, root, panel, setOpen, initialFocus, close]);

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
