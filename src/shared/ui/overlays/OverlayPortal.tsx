import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { OverlayContainer } from './overlay-context';

/** Nested popups stay inside the active dialog's focus and interaction scope. */
export function OverlayPortal({ children }: { children: ReactNode }) {
  const container = useContext(OverlayContainer);
  return createPortal(children, container?.current ?? document.body);
}
