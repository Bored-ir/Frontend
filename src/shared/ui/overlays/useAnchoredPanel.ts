import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

export type AnchorAlign = 'start' | 'end';

export function useAnchoredPanel(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  align: AnchorAlign = 'start',
  { allowAnchorOverlap = false }: { allowAnchorOverlap?: boolean } = {},
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open) return;
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    function update() {
      if (!anchor || !panel) return;
      const rect = anchor.getBoundingClientRect();
      const viewport = window.visualViewport;
      const leftEdge = (viewport?.offsetLeft ?? 0) + 8;
      const topEdge = (viewport?.offsetTop ?? 0) + 8;
      const width = (viewport?.width ?? window.innerWidth) - 16;
      const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - 16;
      panel.style.maxWidth = width + 'px';
      const bounds = panel.getBoundingClientRect();
      const rtl = getComputedStyle(anchor).direction === 'rtl';
      panel.lang = anchor.closest<HTMLElement>('[lang]')?.lang ?? document.documentElement.lang;
      const end = (align === 'end') !== rtl;
      const left = Math.max(
        leftEdge,
        Math.min(end ? rect.right - bounds.width : rect.left, leftEdge + width - bounds.width),
      );
      const below = Math.max(0, bottomEdge - rect.bottom - 8);
      const above = Math.max(0, rect.top - topEdge - 8);
      const flip = bounds.height > below && above > below;
      // Taller composed pickers may use the viewport instead of clipping at their trigger.
      const naturalHeight = Math.max(bounds.height, panel.scrollHeight);
      const overlap = allowAnchorOverlap && naturalHeight > Math.max(above, below);
      const height = Math.min(bounds.height, flip ? above : below);
      const next: CSSProperties & { '--anchor-width': string } = {
        '--anchor-width': rect.width + 'px',
        position: 'fixed',
        left,
        top: overlap
          ? Math.max(topEdge, Math.min(rect.bottom + 8, bottomEdge - naturalHeight))
          : flip
            ? Math.max(topEdge, rect.top - height - 8)
            : Math.max(topEdge, rect.bottom + 8),
        maxWidth: width,
        maxHeight: Math.max(0, overlap ? bottomEdge - topEdge : flip ? above : below),
        overflowY: 'auto',
        zIndex: 60,
        direction: rtl ? 'rtl' : 'ltr',
      };
      setStyle((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    observer.observe(anchor);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
    };
  }, [open, anchorRef, panelRef, align, allowAnchorOverlap]);
  return style;
}
