import { useEffect, useRef } from 'react';

/** Focus targets are registered by their owners; CSS and markup are not behavior contracts. */
export function useBoardFocus() {
  const taskOpeners = useRef(new Map<string, HTMLButtonElement>());
  const navigationToggleRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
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
    navigationToggleRef,
    searchRef,
    statusRef,
    summaryRef,
    detailsRef,
    registerTaskOpener(id: string, element: HTMLButtonElement | null) {
      if (element) taskOpeners.current.set(id, element);
      else taskOpeners.current.delete(id);
    },
    focusTask(id: string) {
      afterRender(() => taskOpeners.current.get(id)?.focus({ preventScroll: true }));
    },
    focusNavigation() {
      afterRender(() => navigationToggleRef.current?.focus({ preventScroll: true }));
    },
    focusSearch() {
      afterRender(() => searchRef.current?.focus());
    },
    scrollToDetails() {
      afterRender(() =>
        detailsRef.current?.scrollIntoView({
          block: 'start',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'instant'
            : 'smooth',
        }),
      );
    },
  };
}
