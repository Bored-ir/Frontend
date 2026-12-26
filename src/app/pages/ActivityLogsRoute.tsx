import { catalogApi } from '../../features/catalog/api/catalog-api';
import { ActivityLogsTimeline } from '../../features/activity-logs/ActivityLogsTimeline';
import { privateKey, useSession } from '../../shared/api/session';
import { useBoardCards, useBoardMembers } from '../../features/boards/hooks/useBoardQueries';
import { formatTaskKey } from '../../features/tasks/public-api';
import { sprintWorkspaceHref, useLocation } from '../../shared/hooks/usePathname';
import { tr, type Language } from '../../shared/config/locale';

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
  const members = useBoardMembers(boardId);
  const cards = useBoardCards(boardId);
  const location = useLocation();
  const params = new URL(location, window.location.origin).searchParams;
  params.delete('task');
  const boardHref = sprintWorkspaceHref(boardId, 'board', params.size ? '?' + params : '');
  const directory = new Map(cards.isSuccess ? cards.data.map((card) => [card.id, card]) : []);
  const names = new Map(
    members.isSuccess ? members.data.map((member) => [member.member_id, member.display_name]) : [],
  );
  const memberDirectory = new Map(
    members.isSuccess ? members.data.map((member) => [member.member_id, member]) : [],
  );
  if (session.status !== 'authenticated') return null;

  return (
    <ActivityLogsTimeline
      key={`${session.revision}-${boardId}`}
      boardName={boardName}
      boardHref={boardHref}
      resolveEntry={(entry) => {
        const actor = entry.actor?.trim() || (entry.actorId && names.get(entry.actorId)) || null;
        const member = entry.actorId ? memberDirectory.get(entry.actorId) : undefined;
        const context = {
          ...entry,
          actor,
          names,
          ...(member
            ? {
                actorAvatarColor: member.avatar_color,
                actorAvatarTextColor: member.avatar_text_color,
              }
            : {}),
        };
        if (entry.targetType === 'board' && entry.targetId === boardId)
          return { ...context, target: { href: boardHref, label: boardName } };
        if (entry.targetType === 'member' && entry.targetId) {
          const name = names.get(entry.targetId);
          if (name) return { ...context, target: { label: name } };
        }
        if (entry.targetType !== 'card' || !entry.targetId) return context;
        const card = directory.get(entry.targetId);
        if (!card || card.is_archived || entry.action === 'card.deleted') {
          return cards.isPending
            ? context
            : {
                ...context,
                target: { label: tr(locale, 'Task unavailable', 'وظیفه در دسترس نیست') },
              };
        }
        const search = new URLSearchParams(params);
        if (card.sprint_number) search.set('sprint', String(card.sprint_number));
        search.set('task', String(card.id));
        return {
          ...context,
          target: {
            href: sprintWorkspaceHref(boardId, 'board', '?' + search),
            label: card.card_number ? formatTaskKey(card.card_number) : card.title,
            title: card.title,
          },
        };
      }}
      locale={locale}
      pageSize={pageSize}
      queryKey={[...privateKey(session.revision), 'board-activities', boardId, pageSize]}
      loadPage={async (limit, offset, signal) => {
        const page = await catalogApi.activityPage(boardId, { limit, offset }, signal);
        return {
          count: page.count,
          results: page.results.map((record) => ({
            id: record.id,
            source: 'api' as const,
            actor: record.actor_display_name,
            actorId: record.actor_id,
            targetId: record.target_id,
            targetType: record.target_type,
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
