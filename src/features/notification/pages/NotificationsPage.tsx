import { useMemo, useState } from 'react';
import { tr, type Language } from '../../../shared/config/locale';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import { useNotifications } from '../hooks/useNotifications';
import {
  filterNotifications,
  groupLabel,
  sortNotifications,
  type NotificationCategory,
} from '../lib/notification-utils';
import { NotificationRow } from '../components/NotificationRow';

const filters: NotificationCategory[] = ['all', 'unread', 'invitations', 'cards', 'board-updates'];
export function NotificationsPage({ language }: { language: Language }) {
  const [filter, setFilter] = useState<NotificationCategory>('all');
  const data = useNotifications();
  const toast = useToast();
  const items = useMemo(
    () => filterNotifications(sortNotifications(data.notifications), filter),
    [data.notifications, filter],
  );
  const groups = useMemo(() => {
    const result = new Map<string, typeof items>();
    for (const item of items) {
      const key = groupLabel(item.created_at, new Date(), language);
      result.set(key, [...(result.get(key) ?? []), item]);
    }
    return result;
  }, [items, language]);
  const invitation = async (
    item: Parameters<typeof NotificationRow>[0]['item'],
    kind: 'accept' | 'reject',
  ) => {
    if (item.invitation_id === null) return;
    try {
      await data.invitation.mutateAsync({ id: item.invitation_id, action: kind });
      toast.push({
        title: tr(language, 'Invitation updated', 'دعوت‌نامه به‌روز شد'),
        tone: 'success',
      });
    } catch {
      toast.push({
        title: tr(language, 'Invitation is no longer available', 'دعوت‌نامه دیگر در دسترس نیست'),
        tone: 'error',
      });
    }
  };
  return (
    <section className="mx-auto w-full max-w-5xl px-1 py-2 sm:px-2">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{tr(language, 'Notifications', 'اعلان‌ها')}</h1>
          <p className="mt-1 text-sm text-text-muted">
            {tr(
              language,
              'Stay up to date with your boards and tasks.',
              'از وضعیت بردها و کارت‌های خود باخبر بمانید.',
            )}
          </p>
        </div>
        <Badge tone="primary">
          {data.unread} {tr(language, 'unread', 'خوانده‌نشده')}
        </Badge>
      </header>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {filters.map((value) => (
          <Button
            key={value}
            size="sm"
            variant={filter === value ? 'primary' : 'outline'}
            onClick={() => setFilter(value)}
          >
            {tr(
              language,
              value === 'all'
                ? 'All'
                : value === 'unread'
                  ? 'Unread'
                  : value === 'invitations'
                    ? 'Invitations'
                    : value === 'cards'
                      ? 'Cards'
                      : 'Board Updates',
              value === 'all'
                ? 'همه'
                : value === 'unread'
                  ? 'خوانده‌نشده'
                  : value === 'invitations'
                    ? 'دعوت‌نامه‌ها'
                    : value === 'cards'
                      ? 'کارت‌ها'
                      : 'به‌روزرسانی برد',
            )}
          </Button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        {data.isLoading ? (
          <p className="p-6 text-sm text-text-muted" role="status">
            {tr(language, 'Loading notifications…', 'در حال بارگذاری اعلان‌ها…')}
          </p>
        ) : data.isError ? (
          <div className="p-6">
            <p className="text-sm text-danger-foreground">
              {tr(language, 'Unable to load notifications.', 'بارگذاری اعلان‌ها ممکن نبود.')}
            </p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={() => void data.refresh()}
            >
              {tr(language, 'Retry', 'تلاش دوباره')}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-text-muted">
            {tr(
              language,
              filter === 'all' ? "You're all caught up!" : 'No notifications in this filter.',
              filter === 'all' ? 'اعلان جدیدی ندارید.' : 'اعلانی در این فیلتر وجود ندارد.',
            )}
          </p>
        ) : (
          Array.from(groups, ([label, records]) => (
            <div key={label}>
              <h2 className="border-b border-border bg-surface-2 px-4 py-2 text-sm font-semibold">
                {label}
              </h2>
              {records.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  language={language}
                  onRead={(entry) => {
                    if (entry.read_at === null) void data.markRead.mutateAsync(entry.id);
                  }}
                  onInvitation={(entry, kind) => void invitation(entry, kind)}
                />
              ))}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
