import { useCallback, useEffect, useRef } from 'react';

/** Focus targets are registered by their owners; CSS and markup are not behavior contracts. */
export function useBoardFocus() {
  const taskOpeners = useRef(new Map<string, HTMLButtonElement>());
  const getTaskOpener = useCallback((id: string) => taskOpeners.current.get(id), []);
  const searchRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const pendingFrame = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (pendingFrame.current !== undefined) cancelAnimationFrame(pendingFrame.current);
    },
    [],
  );

  function afterRender(action: () => void) {
    if (pendingFrame.current !== undefined) cancelAnimationFrame(pendingFrame.current);
    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = undefined;
      action();
    });
  }

  return {
    searchRef,
    statusRef,
    summaryRef,
    registerTaskOpener(id: string, element: HTMLButtonElement | null) {
      if (element) taskOpeners.current.set(id, element);
      else taskOpeners.current.delete(id);
    },
    getTaskOpener,
    focusTask(id: string) {
      afterRender(() => getTaskOpener(id)?.focus({ preventScroll: true }));
    },
    focusSearch() {
      afterRender(() => searchRef.current?.focus());
    },
  };
}
