import { emptyCardFields, syncChecklistFields } from '../../tasks/lib/card-defaults';
import type {
  SprintTask,
  TaskChecklistGroup,
  TaskComment,
  TaskLabel,
  TaskLabelColor,
  TaskPerson,
} from '../../tasks/public-api';
import { TASK_LABEL_COLORS } from '../../tasks/types/task-types';
import type { BoardColumn, SprintBoardData } from '../types/board-types';
import type { BoardDto, BoardListDto, CardDto, KanbanDto, WorkspaceDto } from './board-schemas';
import type {
  BoardMemberDto,
  CardChecklistDto,
  CardLabelDto,
  CommentDto,
  DetailCardDto,
} from './card-schemas';

export function labelColorForId(id: number): TaskLabelColor {
  return TASK_LABEL_COLORS[Math.abs(id) % TASK_LABEL_COLORS.length] ?? 'blue';
}

export function mapLabel(label: CardLabelDto | { id: number; name: string }): TaskLabel {
  return {
    id: String(label.id),
    name: label.name,
    color: labelColorForId(label.id),
  };
}

export function mapMember(member: BoardMemberDto): TaskPerson {
  return {
    id: String(member.member_id),
    backendId: member.member_id,
    name: member.display_name,
    role: member.role_display || member.role,
    ...(member.avatar ? { src: member.avatar } : {}),
  };
}

export function mapComment(comment: CommentDto): TaskComment {
  return {
    id: String(comment.id),
    author: comment.display_name,
    authorId: String(comment.user_id),
    body: comment.content,
    createdAt: comment.created_at,
    updatedAt: comment.updated_at,
  };
}

export function mapChecklistGroup(checklist: CardChecklistDto): TaskChecklistGroup {
  return {
    id: String(checklist.id),
    title: checklist.title,
    items: checklist.items.map((item) => ({
      id: String(item.id),
      label: item.content,
      completed: item.is_completed,
    })),
  };
}

export function mapCard(card: CardDto, listId: number): SprintTask {
  const memberIds = card.assignees.map((person) => String(person.id));
  const labelIds = card.labels.map((label) => String(label.id));
  return {
    id: String(card.id),
    backendId: card.id,
    columnId: String(listId),
    title: card.title,
    description: card.description,
    priority: card.priority,
    category: '',
    cardNumber: card.card_number,
    labels: card.labels.map((label) => ({ id: String(label.id), name: label.name })),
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
      total: String(card.checklist_items_total),
      completed: String(card.checklist_items_completed),
      percentage: String(card.checklist_progress_percentage),
    },
    checklist: [],
    comments: [],
    activity: [],
    ...emptyCardFields(),
    memberIds,
    labelIds,
    completed: card.is_completed || Boolean(card.completed_at),
  };
}

export function mergeCardDetail(
  task: SprintTask,
  detail: DetailCardDto,
  checklists: CardChecklistDto[],
  comments: CommentDto[],
): SprintTask {
  const memberIds = detail.assignees.map((person) => String(person.id));
  const labelIds = detail.labels.map((label) => String(label.id));
  const groups =
    checklists.length > 0
      ? checklists.map(mapChecklistGroup)
      : detail.checklist
        ? [mapChecklistGroup(detail.checklist)]
        : [];
  const synced = syncChecklistFields({ checklists: groups });
  return {
    ...task,
    title: detail.title,
    description: detail.description,
    priority: detail.priority,
    columnId: String(detail.board_list_id),
    assigneeId: memberIds[0] ?? '',
    memberIds,
    labelIds,
    dueDate: detail.due_date,
    points: detail.story_point,
    order: detail.position,
    sprintNumber: detail.sprint_number,
    completedAt: detail.completed_at,
    updatedAt: detail.updated_at,
    completed: Boolean(detail.completed_at),
    comments: comments.map(mapComment),
    ...synced,
  };
}
export function mapList(list: BoardListDto): BoardColumn {
  const listType = inferListType(list);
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
  extras?: { labels?: CardLabelDto[]; members?: BoardMemberDto[] },
): SprintBoardData {
  if (board.id !== kanban.board.id) throw new Error('The API returned a different board.');
  const peopleFromCards = kanban.lists.flatMap((list) =>
    list.cards.flatMap((card) =>
      card.assignees.map(
        (person) =>
          [
            person.id,
            {
              id: String(person.id),
              backendId: person.id,
              name: person.display_name,
            },
          ] as const,
      ),
    ),
  );
  const peopleFromMembers = (extras?.members ?? []).map(
    (member) => [member.member_id, mapMember(member)] as const,
  );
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
