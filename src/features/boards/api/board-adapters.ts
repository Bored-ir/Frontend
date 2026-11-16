import type { SprintTask } from '../../tasks/public-api';
import type { BoardColumn, SprintBoardData } from '../types/board-types';
import type { BoardDto, BoardListDto, CardDto, KanbanDto, WorkspaceDto } from './board-schemas';

export function mapCard(card: CardDto, listId: number): SprintTask {
  return {
    id: String(card.id),
    backendId: card.id,
    columnId: String(listId),
    title: card.title,
    description: card.description,
    priority: card.priority,
    category: card.category,
    assigneeId: card.assignee ? String(card.assignee.id) : '',
    dueDate: card.due_date,
    points: card.story_point,
    order: card.position,
    createdAt: card.created_at,
    updatedAt: card.updated_at,
    completedAt: card.completed_at,
    sprintNumber: card.sprint_number,
    isCompleted: card.is_completed,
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
const listTones = {
  todo: 'neutral',
  in_progress: 'purple',
  review: 'amber',
  done: 'peach',
  custom: 'purple',
} as const;
export function mapList(list: BoardListDto): BoardColumn {
  return {
    id: String(list.id),
    backendId: list.id,
    name: list.name,
    persian: list.name,
    listType: list.list_type ?? 'custom',
    order: list.position,
    tone: listTones[list.list_type ?? 'custom'],
    completion: list.list_type === 'done' ? 'complete' : 'unfinished',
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
    ...(board.background_color !== undefined ? { backgroundColor: board.background_color } : {}),
    sprintNumber: kanban.board.current_sprint_number,
    sprintDurationDays: kanban.board.sprint_duration_days,
    isArchived: board.is_archived,
    columns: [...kanban.lists].sort((a, b) => a.position - b.position).map(mapList),
    tasks: kanban.lists.flatMap((list) =>
      [...list.cards].sort((a, b) => a.position - b.position).map((card) => mapCard(card, list.id)),
    ),
    // Assignee summaries identify users, not memberships; never fabricate membership roles.
    people: [
      ...new Map(
        kanban.lists.flatMap((list) =>
          list.cards.flatMap((card) =>
            card.assignee
              ? [
                  [
                    card.assignee.id,
                    {
                      id: String(card.assignee.id),
                      backendId: card.assignee.id,
                      name: card.assignee.display_name,
                    },
                  ] as const,
                ]
              : [],
          ),
        ),
      ).values(),
    ],
  };
}
