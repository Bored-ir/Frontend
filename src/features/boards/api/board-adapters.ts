import type { SprintTask } from '../../tasks/public-api';
import { rosterAvatarColors } from '../../profile/profile';
import { hexToLabelColor } from '../../tasks/lib/label-colors';
import type { BoardColumn, SprintBoardData } from '../types/board-types';
import type {
  BoardDto,
  BoardListDto,
  BoardMemberDto,
  CardDto,
  KanbanDto,
  WorkspaceDto,
} from './board-schemas';

export function mapCard(card: CardDto, listId: number): SprintTask {
  return {
    id: String(card.id),
    backendId: card.id,
    columnId: String(listId),
    title: card.title,
    description: card.description,
    priority: card.priority,
    category: '',
    cardNumber: card.card_number,
    labels: card.labels.map((label) => ({
      id: String(label.id),
      name: label.name,
      color: hexToLabelColor(label.color ?? undefined),
    })),
    labelIds: card.labels.map((label) => String(label.id)),
    assigneeIds: card.assignees.map((person) => String(person.id)),
    assigneeId: card.assignees[0] ? String(card.assignees[0].id) : '',
    dueDate: card.due_date,
    points: card.story_point,
    order: card.position,
    createdAt: card.created_at,
    updatedAt: card.updated_at,
    completedAt: card.completed_at,
    sprintNumber: card.sprint_number,
    isCompleted: card.is_completed,
    doneLabel: card.done_label,
    isOverdue: card.is_overdue,
    durationSeconds: card.task_duration_seconds,
    elapsedSeconds: card.elapsed_seconds,
    remainingSeconds: card.time_remaining_seconds,
    checklistSummary: {
      total: card.checklist_items_total,
      completed: card.checklist_items_completed,
      percentage: card.checklist_progress_percentage,
    },
    // The endpoint provides summary fields, not checklist items or comment bodies.
    checklist: [],
    comments: [],
  };
}
export function mapList(list: BoardListDto): BoardColumn {
  return {
    id: String(list.id),
    backendId: list.id,
    name: list.name,
    persian: list.name,
    listType: 'custom',
    order: list.position,
    tone: 'purple',
    completion: 'unfinished',
  };
}
export function mapBoard(
  board: BoardDto,
  kanban: KanbanDto,
  workspace?: WorkspaceDto,
): SprintBoardData {
  if (board.id !== kanban.board.id) throw new Error('The API returned a different board.');
  return {
    workspaceId: board.workspace_id,
    boardId: board.id,
    workspace: workspace?.name ?? `#${board.workspace_id}`,
    name: board.name,
    description: board.description,
    category: board.category,
    sprintNumber: kanban.board.current_sprint_number,
    sprintDurationDays: kanban.board.sprint_duration_days,
    isArchived: board.is_archived,
    isPublic: board.is_public ?? false,
    columns: [...kanban.lists].sort((a, b) => a.position - b.position).map(mapList),
    tasks: kanban.lists.flatMap((list) =>
      [...list.cards].sort((a, b) => a.position - b.position).map((card) => mapCard(card, list.id)),
    ),
    // Assignee summaries identify users, not memberships; never fabricate membership roles.
    people: [
      ...new Map(
        kanban.lists.flatMap((list) =>
          list.cards.flatMap((card) =>
            card.assignees.map(
              (person) =>
                [
                  person.id,
                  { id: String(person.id), backendId: person.id, name: person.display_name },
                ] as const,
            ),
          ),
        ),
      ).values(),
    ],
  };
}

/** Attach roster-provided initials colors to card-assignee people. */
export function withMemberAvatarColors(
  data: SprintBoardData,
  members: readonly BoardMemberDto[] | undefined,
): SprintBoardData {
  if (!members?.length) return data;
  const byId = new Map(members.map((member) => [member.member_id, member]));
  return {
    ...data,
    people: data.people.map((person) => {
      const member = byId.get(person.backendId);
      if (!member) return person;
      return {
        ...person,
        ...rosterAvatarColors(member),
      };
    }),
  };
}
