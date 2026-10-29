import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

export type AnchorAlign = 'start' | 'end';

/**
 * Fixed-position styles for a panel anchored to a trigger.
 * Portaled overlays need this so backdrop-blur stacking contexts cannot bury them.
 */
export function useAnchoredPanel(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  align: AnchorAlign = 'start',
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({});

  useLayoutEffect(() => {
    if (!open) return;

    function update() {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const gap = 8;
      setStyle({
        position: 'fixed',
        top: rect.bottom + gap,
        zIndex: 40,
        ...(align === 'end'
          ? { right: Math.max(8, window.innerWidth - rect.right), left: 'auto' }
          : { left: Math.max(8, rect.left), right: 'auto' }),
      });
    }

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, anchorRef, align]);

  return style;
}
