import type { SprintTask, TaskComment, TaskInput } from '../types/task-types';
import { hexToLabelColor } from '../lib/label-colors';
import type { CardAttachment } from '../lib/card-defaults';
import { taskPrioritySchema } from './task-schemas';
import type {
  TaskDetailDto,
  TaskCommentDto,
  TaskAttachmentDto,
  TaskLabelDto,
  UpdateTaskDto,
} from './task-schemas';

export function mapTaskLabel(label: TaskLabelDto) {
  return {
    id: String(label.id),
    name: label.name,
    color: hexToLabelColor(label.color ?? undefined),
  };
}

export function mapTaskAttachment(file: TaskAttachmentDto): CardAttachment {
  const mimeType = file.content_type || 'application/octet-stream';
  return {
    id: String(file.id),
    name: file.original_name,
    mimeType,
    size: file.file_size,
    url: file.download_url,
    isImage: mimeType.startsWith('image/'),
    createdAt: file.uploaded_at,
  };
}

export function mapTaskDetail(card: TaskDetailDto, previous: SprintTask): SprintTask {
  return {
    ...previous,
    id: String(card.id),
    backendId: card.id,
    cardNumber: card.card_number,
    columnId: String(card.board_list_id),
    title: card.title,
    description: card.description ?? previous.description,
    priority: card.priority ?? previous.priority,
    assigneeId: card.assignees[0] ? String(card.assignees[0].id) : '',
    assigneeIds: card.assignees.map((person) => String(person.id)),
    labels: card.labels.map(mapTaskLabel),
    labelIds: card.labels.map((label) => String(label.id)),
    points: card.story_point === undefined ? previous.points : card.story_point,
    dueDate: card.due_date === undefined ? previous.dueDate : card.due_date,
    order: card.position ?? previous.order,
    ...(card.sprint_number !== undefined ? { sprintNumber: card.sprint_number } : {}),
    ...(card.created_at === undefined ? {} : { createdAt: card.created_at }),
    ...(card.updated_at === undefined ? {} : { updatedAt: card.updated_at }),
    completedAt: card.completed_at,
    ...(card.is_completed !== undefined ? { isCompleted: card.is_completed } : {}),
    checklistId: card.checklist?.id,
    checklistTitle: card.checklist?.title,
    checklist: [...(card.checklist?.items ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((item) => ({
        id: String(item.id),
        label: item.content,
        completed: item.is_completed ?? false,
      })),
  };
}
export function mapTaskComment(comment: TaskCommentDto): TaskComment {
  return {
    id: String(comment.id),
    authorId: String(comment.user_id),
    author: comment.display_name,
    body: comment.content,
    createdAt: comment.created_at,
  };
}
export function taskChangesDto(changes: Partial<TaskInput>): UpdateTaskDto {
  return {
    ...(changes.title !== undefined ? { title: changes.title } : {}),
    ...(changes.description !== undefined ? { description: changes.description } : {}),
    ...(changes.columnId !== undefined ? { board_list_id: Number(changes.columnId) } : {}),
    ...(changes.priority !== undefined
      ? { priority: taskPrioritySchema.parse(changes.priority) }
      : {}),
    ...(changes.points !== undefined ? { story_point: changes.points } : {}),
    ...(changes.dueDate !== undefined ? { due_date: changes.dueDate } : {}),
    ...(changes.assigneeIds !== undefined
      ? { assignee_ids: changes.assigneeIds.map(Number) }
      : changes.assigneeId !== undefined
        ? { assignee_ids: changes.assigneeId ? [Number(changes.assigneeId)] : [] }
        : {}),
    ...(changes.labelIds !== undefined ? { label_ids: changes.labelIds.map(Number) } : {}),
  };
}
