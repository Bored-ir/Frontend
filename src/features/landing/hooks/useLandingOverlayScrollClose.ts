import { useEffect } from 'react';

const notificationDialogSelector =
  '[role="dialog"][aria-label="Notifications"], [role="dialog"][aria-label="اعلان‌ها"]';

function overlaySelector() {
  return `body > [role="listbox"], ${notificationDialogSelector}`;
}

function openLandingOverlays() {
  return [...document.querySelectorAll<HTMLElement>(overlaySelector())];
}

function scrollHappenedInsideOverlay(target: EventTarget | null) {
  if (!(target instanceof Node)) return false;
  const element = target instanceof Element ? target : target.parentElement;
  return Boolean(element?.closest(`[role="listbox"], ${notificationDialogSelector}`));
}

function closeOverlay(panel: HTMLElement) {
  panel.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
  );
}

export function useLandingOverlayScrollClose() {
  useEffect(() => {
    const onScroll = (event: Event) => {
      if (scrollHappenedInsideOverlay(event.target)) return;
      const overlays = openLandingOverlays();
      if (overlays.length === 0) return;
      for (const overlay of overlays) closeOverlay(overlay);
    };
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, []);
}
