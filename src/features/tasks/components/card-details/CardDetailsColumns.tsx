import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

const DEFAULT_MAIN = 62;
const MIN_MAIN = 42;
const MAX_MAIN = 78;

function clampMain(value: number) {
  return Math.min(MAX_MAIN, Math.max(MIN_MAIN, value));
}

function useStackedColumns() {
  const query = '(max-width: 800px)';
  const [stacked, setStacked] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(query);
    const apply = () => setStacked(media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, []);
  return stacked;
}

/** Side-by-side card body. The separator resizes the details column against comments. */
export function CardDetailsColumns({
  main,
  side,
  resizeLabel,
}: {
  main: ReactNode;
  side: ReactNode;
  resizeLabel: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [mainPercent, setMainPercent] = useState(DEFAULT_MAIN);
  const stacked = useStackedColumns();

  function percentFromClientX(clientX: number) {
    const frame = frameRef.current;
    if (!frame) return mainPercent;
    const bounds = frame.getBoundingClientRect();
    if (bounds.width <= 0) return mainPercent;
    const rtl = getComputedStyle(frame).direction === 'rtl';
    const ratio = rtl
      ? (bounds.right - clientX) / bounds.width
      : (clientX - bounds.left) / bounds.width;
    return clampMain(ratio * 100);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    dragging.current = true;
    frameRef.current?.setAttribute('data-resizing', 'true');
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setMainPercent(percentFromClientX(event.clientX));
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    setMainPercent(percentFromClientX(event.clientX));
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    dragging.current = false;
    frameRef.current?.removeAttribute('data-resizing');
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const frame = frameRef.current;
    const rtl = frame ? getComputedStyle(frame).direction === 'rtl' : false;
    const growKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const shrinkKey = rtl ? 'ArrowRight' : 'ArrowLeft';
    const step = event.shiftKey ? 8 : 3;
    if (event.key === growKey) {
      event.preventDefault();
      setMainPercent((value) => clampMain(value + step));
    } else if (event.key === shrinkKey) {
      event.preventDefault();
      setMainPercent((value) => clampMain(value - step));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setMainPercent(MIN_MAIN);
    } else if (event.key === 'End') {
      event.preventDefault();
      setMainPercent(MAX_MAIN);
    }
  }

  return (
    <div
      ref={frameRef}
      className="card-details-columns"
      style={{ '--card-details-main': `${mainPercent}%` } as CSSProperties}
    >
      <div className="card-details-main">{main}</div>
      {stacked ? null : (
        <div
          className="card-details-splitter"
          role="separator"
          aria-orientation="vertical"
          aria-label={resizeLabel}
          aria-valuemin={MIN_MAIN}
          aria-valuemax={MAX_MAIN}
          aria-valuenow={Math.round(mainPercent)}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
        />
      )}
      <aside className="card-details-side">{side}</aside>
    </div>
  );
}
