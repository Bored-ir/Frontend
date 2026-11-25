import { catalogApi } from '../../features/catalog/api/catalog-api';
import { ActivityLogsTimeline } from '../../features/activity-logs/ActivityLogsTimeline';
import { privateKey, useSession } from '../../shared/api/session';
import type { Language } from '../../shared/config/locale';

const pageSize = 50;

export function ActivityLogsRoute({
  boardId,
  boardName,
  locale,
}: {
  boardId: number;
  boardName: string;
  locale: Language;
}) {
  const session = useSession();
  if (session.status !== 'authenticated') return null;

  return (
    <ActivityLogsTimeline
      boardName={boardName}
      locale={locale}
      pageSize={pageSize}
      queryKey={[...privateKey(session.revision), 'board-activities', boardId, pageSize]}
      loadPage={async (limit, offset, signal) => {
        const page = await catalogApi.activityPage(boardId, { limit, offset }, signal);
        return {
          count: page.count,
          results: page.results.map((record) => ({
            id: record.id,
            actor: record.actor_display_name,
            action: record.action,
            description: record.description,
            field: record.field_name,
            oldValue: record.old_value,
            newValue: record.new_value,
            createdAt: record.created_at,
          })),
        };
      }}
    />
  );
}
