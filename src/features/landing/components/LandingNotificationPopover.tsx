import { useRef } from 'react';
import { useAnchoredPanel } from '../../../shared/ui/overlays/useAnchoredPanel';
import { usePopup } from '../../../shared/ui/overlays/usePopup';
import { OverlayPortal } from '../../../shared/ui/overlays/OverlayPortal';
import { Button } from '../../../shared/ui/primitives/Button';
import { BellIcon } from '../../../shared/ui/primitives/icons';
import { tr, type Language } from '../../../shared/config/locale';
import type { UiSurface } from '../../../shared/ui/glass';
import type { LandingNotificationViewData } from '../landing-notification-view';
import { LandingNotificationRow } from './LandingNotificationRow';

export function LandingNotificationPopover({
  language,
  surface = 'glass',
  data,
  open,
  showAll = false,
  onOpenChange,
  onViewAll,
}: {
  language: Language;
  surface?: UiSurface;
  data: LandingNotificationViewData;
  open: boolean;
  showAll?: boolean;
  onOpenChange: (open: boolean) => void;
  onViewAll: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelStyle = useAnchoredPanel(open, root, panel, 'end');
  const popup = usePopup(open, root, panel, onOpenChange, 'button');
  const unreadLabel = `${data.unread} ${tr(language, 'unread', 'خوانده‌نشده')}`;
  return (
    <div ref={root} className="relative inline-flex">
      <Button
        variant="ghost"
        size="icon"
        surface={surface}
        className="relative"
        aria-label={tr(language, 'Notifications', 'اعلان‌ها')}
        aria-description={data.unread > 0 ? unreadLabel : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          onOpenChange(!open);
          if (!open) void data.refresh();
        }}
      >
        <BellIcon className="size-5" />
        {data.unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -inset-e-1 -top-1 min-w-4 rounded-full bg-danger px-1 text-[10px] leading-4 text-on-danger"
          >
            {data.unread > 99 ? '99+' : data.unread}
          </span>
        )}
      </Button>
      {open && (
        <OverlayPortal>
          <div
            ref={panel}
            role="dialog"
            aria-label={tr(language, 'Notifications', 'اعلان‌ها')}
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key === 'Escape') popup.onKeyDown(event);
            }}
            style={{ position: 'fixed', top: 0, insetInlineEnd: 8, ...panelStyle }}
            className="w-[min(26rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border px-3 py-3">
              <strong>{tr(language, 'Notifications', 'اعلان‌ها')}</strong>
              {data.unread > 0 && <span className="text-xs text-text-muted">{unreadLabel}</span>}
            </div>
            {data.isLoading ? (
              <p className="p-5 text-sm text-text-muted" role="status">
                {tr(language, 'Loading notifications…', 'در حال بارگذاری اعلان‌ها…')}
              </p>
            ) : data.isError ? (
              <div className="p-5 text-sm text-danger-foreground">
                <p>
                  {tr(language, 'Unable to load notifications.', 'بارگذاری اعلان‌ها ممکن نبود.')}
                </p>
                <Button
                  className="mt-2"
                  size="sm"
                  variant="outline"
                  onClick={() => void data.refresh()}
                >
                  {tr(language, 'Retry', 'تلاش دوباره')}
                </Button>
              </div>
            ) : data.notifications.length === 0 ? (
              <p className="p-5 text-sm text-text-muted">
                {tr(language, "You're all caught up!", 'اعلان جدیدی ندارید.')}
              </p>
            ) : (
              <div className="max-h-[min(28rem,65vh)] overflow-y-auto">
                {(showAll ? data.notifications : data.notifications.slice(0, 5)).map((item) => (
                  <LandingNotificationRow
                    key={item.id}
                    item={item}
                    language={language}
                    compact
                    onRead={data.markRead}
                    onInvitation={data.updateInvitation}
                    {...data.invitationState(item)}
                  />
                ))}
              </div>
            )}
            <button
              type="button"
              className="w-full border-t border-border px-3 py-3 text-sm font-medium text-primary-foreground hover:bg-surface-2"
              onClick={() => {
                onViewAll();
              }}
            >
              {tr(language, 'View all notifications', 'مشاهده همه اعلان‌ها')}
            </button>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
