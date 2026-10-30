import { createContext, type RefObject } from 'react';
export const OverlayContainer = createContext<RefObject<HTMLElement | null> | null>(null);
