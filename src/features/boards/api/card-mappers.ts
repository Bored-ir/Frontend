import type { TaskInput } from '../../tasks/public-api';
import type { TaskPriority } from '../../../shared/lib/task-priority';
import type { CreateCardDto, PatchCardDto } from './card-schemas';

export function toApiPriority(priority: TaskPriority): 'high' | 'medium' | 'low' {
  if (priority === 'low' || priority === 'very_low') return 'low';
  if (priority === 'medium') return 'medium';
  return 'high';
}

export function toCreateCardDto(input: TaskInput): CreateCardDto {
  const assigneeIds = input.assigneeIds?.length
    ? input.assigneeIds
    : input.assigneeId
      ? [input.assigneeId]
      : [];
  return {
    board_list_id: Number(input.columnId),
    title: input.title,
    description: input.description,
    priority: toApiPriority(input.priority),
    assignee_ids: assigneeIds
      .map((id) => Number(id))
      .filter((id) => Number.isSafeInteger(id) && id > 0),
    label_ids: (input.labelIds ?? [])
      .map((id) => Number(id))
      .filter((id) => Number.isSafeInteger(id) && id > 0),
    story_point: input.points,
    due_date: input.dueDate,
  };
}

export function toPatchCardDto(changes: Partial<TaskInput>): PatchCardDto {
  const patch: PatchCardDto = {};
  if (changes.columnId !== undefined) patch.board_list_id = Number(changes.columnId);
  if (changes.title !== undefined) patch.title = changes.title;
  if (changes.description !== undefined) patch.description = changes.description;
  if (changes.priority !== undefined) patch.priority = toApiPriority(changes.priority);
  if (changes.assigneeIds !== undefined) {
    patch.assignee_ids = changes.assigneeIds
      .map((id) => Number(id))
      .filter((id) => Number.isSafeInteger(id) && id > 0);
  } else if (changes.assigneeId !== undefined) {
    patch.assignee_ids = changes.assigneeId
      ? [Number(changes.assigneeId)].filter((id) => Number.isSafeInteger(id) && id > 0)
      : [];
  }
  if (changes.labelIds !== undefined) {
    patch.label_ids = changes.labelIds
      .map((id) => Number(id))
      .filter((id) => Number.isSafeInteger(id) && id > 0);
  }
  if (changes.points !== undefined) patch.story_point = changes.points;
  if (changes.dueDate !== undefined) patch.due_date = changes.dueDate;
  return patch;
}
