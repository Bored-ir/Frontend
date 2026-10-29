import { createContext, useContext } from 'react';

import type { ToastInput } from './toast-types';

export type ToastContextValue = {
  push: (toast: ToastInput) => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider.');
  return context;
}
