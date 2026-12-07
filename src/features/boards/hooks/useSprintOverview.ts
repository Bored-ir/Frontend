import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

const expandDistance = 36;
const scrollJitterDistance = 8;
const gesturePause = 180;

function scrollToTop(content: HTMLDivElement | null) {
  content?.querySelector('.sprint-columns')?.scrollTo({ top: 0, behavior: 'instant' });
  content?.scrollTo({ top: 0, behavior: 'instant' });
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function useSprintOverview(dragging: RefObject<boolean>) {
  const contentRef = useRef<HTMLDivElement>(null);
  const collapsedRef = useRef(false);
  const [collapsed, setCollapsed] = useState(false);
  const update = useCallback((next: boolean) => {
    if (next === collapsedRef.current) return;
    collapsedRef.current = next;
    setCollapsed(next);
  }, []);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    let upwardDistance = 0;
    let returningToTop = false;
    let lastWheel = 0;
    let touchOrigin: Touch | undefined;
    let touchY = 0;

    function canTrack(event: Event) {
      return !(
        dragging.current ||
        event.defaultPrevented ||
        document.querySelector('dialog[open]') ||
        document.activeElement?.closest('.sprint-heading-copy') ||
        (event.target instanceof Element && event.target.closest('.sprint-heading-description'))
      );
    }

    function scrollPosition() {
      const columns = content?.querySelector('.sprint-columns');
      return Math.max(0, window.scrollY, content?.scrollTop ?? 0, columns?.scrollTop ?? 0);
    }

    function restoreAtTop() {
      if (!returningToTop || scrollPosition() > 0) return;
      returningToTop = false;
      upwardDistance = 0;
      if (!dragging.current && !document.querySelector('dialog[open]')) update(false);
    }

    function track(event: Event, delta: number) {
      if (!delta) return;
      if (!canTrack(event)) {
        upwardDistance = 0;
        returningToTop = false;
        return;
      }

      if (delta > 0) {
        upwardDistance = 0;
        returningToTop = false;
        update(true);
        return;
      }
      if (!collapsedRef.current) return;

      // Ignore small reversals near the top, including lists too short to scroll.
      upwardDistance -= delta;
      returningToTop ||=
        scrollPosition() >= scrollJitterDistance || upwardDistance >= expandDistance;
      restoreAtTop();
    }

    function onWheel(event: WheelEvent) {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
        upwardDistance = 0;
        return;
      }
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? window.innerHeight
            : 1;
      if (event.timeStamp - lastWheel > gesturePause) upwardDistance = 0;
      lastWheel = event.timeStamp;
      track(event, event.deltaY * unit);
    }

    function onTouchStart(event: TouchEvent) {
      upwardDistance = 0;
      touchOrigin = event.touches.length === 1 ? event.touches[0] : undefined;
      touchY = touchOrigin?.clientY ?? 0;
    }

    function onTouchMove(event: TouchEvent) {
      const touch = event.touches[0];
      if (!touchOrigin || event.touches.length !== 1 || !touch) return;
      const delta = touchY - touch.clientY;
      touchY = touch.clientY;
      if (
        Math.abs(touch.clientY - touchOrigin.clientY) >
        Math.abs(touch.clientX - touchOrigin.clientX)
      ) {
        track(event, delta);
      } else {
        upwardDistance = 0;
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      const columns = event.target;
      if (!(columns instanceof HTMLElement) || !columns.matches('.sprint-columns')) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (!['PageDown', 'PageUp', 'Home', 'End'].includes(event.key) || !canTrack(event)) return;

      // Native keyboard scrolling can continue on the compositor after Home resets the page.
      // Keep the board's vertical keyboard scrolls instant so successive commands share a position.
      if (event.key === 'Home') {
        event.preventDefault();
        returningToTop = collapsedRef.current;
        scrollToTop(content);
        restoreAtTop();
        return;
      }

      const scroller =
        getComputedStyle(columns).overflowY === 'visible' ? document.scrollingElement : columns;
      if (!scroller) return;
      const up = event.key === 'PageUp';
      track(event, up ? -expandDistance : 1);
      event.preventDefault();
      const top =
        event.key === 'End'
          ? scroller.scrollHeight
          : scroller.scrollTop + scroller.clientHeight * (up ? -0.875 : 0.875);
      scroller.scrollTo({ top, behavior: 'instant' });
      restoreAtTop();
    }

    // Listen to scroll intent so a short list can still collapse, and layout changes
    // or drag autoscroll cannot be mistaken for a change of direction.
    const listeners = new AbortController();
    const options = { passive: true, signal: listeners.signal };
    content.addEventListener('wheel', onWheel, options);
    content.addEventListener('touchstart', onTouchStart, options);
    content.addEventListener('touchmove', onTouchMove, options);
    content.addEventListener('keydown', onKeyDown, { signal: listeners.signal });
    content.addEventListener('scroll', restoreAtTop, { ...options, capture: true });
    window.addEventListener('scroll', restoreAtTop, options);
    return () => listeners.abort();
  }, [dragging, update]);

  const expand = useCallback(() => {
    scrollToTop(contentRef.current);
    update(false);
  }, [update]);
  return { contentRef, collapsed, expand };
}
