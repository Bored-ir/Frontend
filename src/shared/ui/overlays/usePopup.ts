import { useCallback, useEffect, type KeyboardEvent, type RefObject } from 'react';

const openPopupBoundaries = new WeakSet<EventTarget>();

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
    const triggerRoot = root.current;
    const popupPanel = panel.current;
    if (!triggerRoot || !popupPanel) return;
    openPopupBoundaries.add(triggerRoot);
    openPopupBoundaries.add(popupPanel);
    (popupPanel.querySelector<HTMLElement>(initialFocus) ?? popupPanel).focus();
    const outside = (event: Event) => {
      const path = event.composedPath();
      if (!path.includes(triggerRoot) && !path.includes(popupPanel)) setOpen(false);
    };
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') return;
      // Nested portals can live inside a parent popup. Escape belongs to the closest one.
      const boundary = event.composedPath().find((target) => openPopupBoundaries.has(target));
      if (boundary !== triggerRoot && boundary !== popupPanel) return;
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
      openPopupBoundaries.delete(triggerRoot);
      openPopupBoundaries.delete(popupPanel);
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
