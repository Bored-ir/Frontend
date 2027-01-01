import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type HTMLAttributes,
} from 'react';
import { cn } from '../../lib/cn';
import { OverlayPortal } from './OverlayPortal';
import { useAnchoredPanel } from './useAnchoredPanel';

export type TooltipProps = {
  content: string;
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  className?: string;
  touch?: boolean;
};

export function Tooltip({ content, children, className, touch = false }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focused = useRef(false);
  function show() {
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    setOpen(true);
  }
  function hide() {
    if (!focused.current) dismissTimer.current = setTimeout(() => setOpen(false), 150);
  }
  useEffect(
    () => () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    },
    [],
  );
  const style = useAnchoredPanel(open, root, panel);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setOpen(false);
    }
    function dismissOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target) &&
        !panel.current?.contains(event.target)
      )
        setOpen(false);
    }
    document.addEventListener('keydown', dismiss, true);
    if (touch) document.addEventListener('pointerdown', dismissOutside);
    return () => {
      document.removeEventListener('keydown', dismiss, true);
      if (touch) document.removeEventListener('pointerdown', dismissOutside);
    };
  }, [open, touch]);
  return (
    <span
      ref={root}
      className={cn('inline-flex', className)}
      onClick={touch ? show : undefined}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={() => {
        focused.current = true;
        show();
      }}
      onBlur={() => {
        focused.current = false;
        setOpen(false);
      }}
    >
      {cloneElement(children, {
        'aria-describedby':
          [children.props['aria-describedby'], open ? tooltipId : undefined]
            .filter(Boolean)
            .join(' ') || undefined,
      })}
      {open ? (
        <OverlayPortal>
          <span
            ref={panel}
            id={tooltipId}
            role="tooltip"
            style={style}
            onMouseEnter={show}
            onMouseLeave={hide}
            className={cn(
              'max-w-xs rounded-md border border-border bg-surface px-3 py-2 text-xs text-text shadow-md',
              touch && 'max-h-48 overflow-auto whitespace-pre-wrap wrap-anywhere',
            )}
          >
            {touch ? <bdi>{content}</bdi> : content}
          </span>
        </OverlayPortal>
      ) : null}
    </span>
  );
}
