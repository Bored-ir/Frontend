import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { glassPanelClass } from '../glass';
import { Button } from '../primitives/Button';
import { XIcon } from '../primitives/icons';
import { Modal, type ModalProps } from './Modal';
import './side-panel.css';

type SidePanelProps = Omit<ModalProps, 'placement' | 'size'> & {
  presentation?: 'modal' | 'docked' | 'centered';
  header?: ReactNode;
  closeLabel?: string;
};

/** Shares the modal's focus, dismissal and nested-popup contract. */
export function SidePanel({
  presentation = 'modal',
  header,
  closeLabel = 'Close task details',
  ...props
}: SidePanelProps) {
  if (presentation === 'docked')
    return <DockedPanel {...props} header={header} closeLabel={closeLabel} />;
  if (presentation === 'centered')
    return (
      <Modal {...props} size="large" placement="center" header={header} closeLabel={closeLabel} />
    );
  return <Modal {...props} size="standard" placement="end" />;
}

function DockedPanel({
  open,
  onClose,
  title,
  children,
  header,
  footer,
  className,
  classNames = {},
  closeLabel,
  surface = 'solid',
}: SidePanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const frame = requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(frame);
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [open]);
  return (
    <aside
      ref={panelRef}
      className={cn('docked-side-panel', surface === 'glass' && glassPanelClass, className)}
      data-surface={surface}
      aria-label={title}
      aria-hidden={!open}
      inert={!open}
      data-open={open}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <header className={cn('docked-side-panel__header', classNames.header)}>
        {header ?? <h2>{title}</h2>}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label={closeLabel}
          className={classNames.closeButton}
        >
          <XIcon />
        </Button>
      </header>
      <div className={cn('docked-side-panel__body', classNames.body)}>{children}</div>
      {footer && <footer className="docked-side-panel__footer">{footer}</footer>}
    </aside>
  );
}
