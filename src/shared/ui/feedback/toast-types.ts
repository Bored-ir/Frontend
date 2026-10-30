export type ToastTone = 'success' | 'error' | 'warning' | 'info';

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** null persists; action toasts persist by default. */
  durationMs?: number | null;
  action?: ToastAction;
};

export type ToastRecord = {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  durationMs?: number | null;
  action?: ToastAction;
};
