import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react';

import { tr, type Language } from '../../config/locale';
import { cn } from '../../lib/cn';
import { AlertIcon, CheckIcon, InfoIcon, WarningIcon, XIcon } from '../primitives/icons';
import { ToastContext } from './toast-context';
import type { ToastInput, ToastRecord, ToastTone } from './toast-types';

const toneClass: Record<ToastTone, string> = {
  success: 'border-success/40 bg-surface',
  error: 'border-danger/40 bg-surface',
  warning: 'border-warning/40 bg-surface',
  info: 'border-info/40 bg-surface',
};

const toneIcon: Record<ToastTone, ReactNode> = {
  success: <CheckIcon className="size-4 shrink-0 text-success-foreground" />,
  error: <AlertIcon className="size-4 shrink-0 text-danger-foreground" />,
  warning: <WarningIcon className="size-4 shrink-0 text-warning-foreground" />,
  info: <InfoIcon className="size-4 shrink-0 text-info-foreground" />,
};

function ToastItem({
  toast,
  onDismiss,
  dismissLabel,
  language,
}: {
  toast: ToastRecord;
  onDismiss: (id: string) => void;
  dismissLabel: string;
  language: Language;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  useEffect(() => {
    if (paused || toast.durationMs === null || (toast.action && toast.durationMs === undefined))
      return;
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.durationMs ?? 4500);
    return () => window.clearTimeout(timer);
  }, [onDismiss, toast.durationMs, toast.id, toast.action, paused]);

  return (
    <div
      role="status"
      aria-live="polite"
      lang={language}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className={cn(
        'pointer-events-auto flex h-auto w-[calc(100%-2rem)] max-w-toast items-start gap-3 rounded-lg border p-3 shadow-md sm:min-w-toast',
        toneClass[toast.tone],
      )}
    >
      <span className="mt-0.5 shrink-0">{toneIcon[toast.tone]}</span>
      <div className="min-w-0 flex-1 text-start">
        <p className="text-sm font-semibold text-text [overflow-wrap:anywhere]">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 text-xs text-text-muted [overflow-wrap:anywhere]">
            {toast.description}
          </p>
        ) : null}
        {toast.action ? (
          <button
            type="button"
            className="mt-2 text-xs font-medium text-primary-foreground hover:underline"
            onClick={() => {
              toast.action?.onClick();
              onDismiss(toast.id);
            }}
          >
            {toast.action.label}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={dismissLabel}
        className="shrink-0 rounded-sm p-1 text-text-muted hover:text-text"
        onClick={() => onDismiss(toast.id)}
      >
        <XIcon className="size-4" />
      </button>
    </div>
  );
}

export function ToastProvider({
  children,
  language = 'en',
}: {
  children: ReactNode;
  language?: Language;
}) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const regionId = useId();
  const dismissLabel = tr(language, 'Dismiss notification', 'بستن اعلان');

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((toast: ToastInput) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((current) => [
      ...current,
      {
        id,
        title: toast.title,
        ...(toast.description !== undefined ? { description: toast.description } : {}),
        tone: toast.tone ?? 'info',
        ...(toast.durationMs !== undefined ? { durationMs: toast.durationMs } : {}),
        ...(toast.action !== undefined ? { action: toast.action } : {}),
      },
    ]);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Keep stack physical end (top-right on auth); each toast carries its own dir. */}
      <div
        id={regionId}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex max-h-[min(100dvh,100%)] flex-col items-center gap-2 overflow-y-auto p-4 sm:items-end"
      >
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={dismiss}
            dismissLabel={dismissLabel}
            language={language}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
