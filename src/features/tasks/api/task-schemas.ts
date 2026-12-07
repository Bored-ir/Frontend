import { z } from 'zod/mini';

export const taskEntityId = z.int().check(z.positive(), z.maximum(Number.MAX_SAFE_INTEGER));
const nonnegative = z.int().check(z.nonnegative());
const points = z.nullable(z.int().check(z.positive()));
const timestamp = z.iso.datetime({ offset: true });
export const apiTaskPriorities = ['high', 'medium', 'low'] as const;
export const taskPrioritySchema = z.enum(apiTaskPriorities);
const person = z.object({ id: taskEntityId, display_name: z.string() });
const labelColorHex = z.string().check(z.minLength(4), z.maxLength(7));
export const taskLabelSchema = z.object({
  id: taskEntityId,
  name: z.string(),
  // Live API returns a hex color; keep parsing tolerant of null/omission.
  color: z.optional(z.nullable(labelColorHex)),
});
export const createTaskLabelSchema = z.strictObject({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(100)),
  color: z.optional(labelColorHex),
});
export const patchTaskLabelSchema = z
  .strictObject({
    name: z.optional(z.string().check(z.trim(), z.minLength(1), z.maxLength(100))),
    color: z.optional(labelColorHex),
  })
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply a label change.'));
export const taskAttachmentSchema = z.object({
  id: taskEntityId,
  original_name: z.string(),
  content_type: z.string(),
  file_size: z.int().check(z.nonnegative()),
  uploaded_by_id: taskEntityId,
  uploaded_at: timestamp,
  download_url: z.string(),
});

/** Kanban summaries and card details are different server representations. */
export const taskSummarySchema = z.object({
  id: taskEntityId,
  card_number: taskEntityId,
  title: z.string(),
  description: z.string(),
  created_by_user: person,
  assignees: z.array(person),
  labels: z.array(taskLabelSchema),
  priority: taskPrioritySchema,
  priority_display: z.string(),
  story_point: z.nullable(nonnegative),
  sprint_number: z.nullable(z.int()),
  position: nonnegative,
  due_date: z.nullable(timestamp),
  created_at: timestamp,
  updated_at: timestamp,
  completed_at: z.nullable(timestamp),
  is_completed: z.boolean(),
  done_label: z.nullable(taskLabelSchema),
  checklist_count: nonnegative,
  checklist_items_total: nonnegative,
  checklist_items_completed: nonnegative,
  checklist_progress_percentage: z.number(),
  task_duration_seconds: z.nullable(z.int()),
  elapsed_seconds: z.int(),
  time_remaining_seconds: z.nullable(z.int()),
  is_overdue: z.boolean(),
});
export const checklistItemSchema = z.object({
  id: taskEntityId,
  content: z.string(),
  // Live checklist items allow zero points; card writes still use positive-or-null `points`.
  story_point: z.optional(z.nullable(nonnegative)),
  is_completed: z.optional(z.boolean()),
  position: nonnegative,
  completed_by_user: z.optional(z.nullable(taskEntityId)),
  completed_at: z.optional(z.nullable(timestamp)),
  created_at: z.optional(timestamp),
});
export const taskChecklistSchema = z.object({
  id: taskEntityId,
  title: z.string(),
  items: z.array(checklistItemSchema),
  created_at: timestamp,
});
export const taskDetailSchema = z.object({
  id: taskEntityId,
  board_id: taskEntityId,
  board_list_id: taskEntityId,
  card_number: taskEntityId,
  title: z.string(),
  // Live detail may omit description or send null.
  description: z.optional(z.nullable(z.string())),
  priority: z.optional(z.nullable(taskPrioritySchema)),
  assignees: z.array(person),
  labels: z.array(taskLabelSchema),
  // Kanban/detail both allow null sprint; do not require positive-only.
  sprint_number: z.optional(z.nullable(z.int())),
  // Summaries permit zero points; detail must accept the same observations.
  story_point: z.optional(z.nullable(nonnegative)),
  position: z.optional(nonnegative),
  due_date: z.optional(z.nullable(timestamp)),
  completed_at: z.optional(z.nullable(timestamp)),
  is_completed: z.optional(z.boolean()),
  is_archived: z.optional(z.boolean()),
  // Live Card requires `checklists[]`. Keep singular optional for older fixtures/mocks.
  checklist: z.optional(z.nullable(z.union([taskChecklistSchema, z.array(taskChecklistSchema)]))),
  checklists: z.optional(z.array(taskChecklistSchema)),
  attachments: z.optional(z.array(taskAttachmentSchema)),
  // The published detail and write examples omit these timestamps.
  created_at: z.optional(timestamp),
  updated_at: z.optional(timestamp),
});

/** Normalize embedded checklist / checklists into a stable list. */
export function normalizeTaskChecklists(
  card: Pick<z.infer<typeof taskDetailSchema>, 'checklist' | 'checklists'>,
): z.infer<typeof taskChecklistSchema>[] {
  if (card.checklists !== undefined) return card.checklists;
  if (Array.isArray(card.checklist)) return card.checklist;
  if (card.checklist) return [card.checklist];
  return [];
}
const writableCard = {
  board_list_id: taskEntityId,
  title: z.string().check(z.trim(), z.minLength(1), z.maxLength(255)),
  description: z.string(),
  priority: taskPrioritySchema,
  assignee_ids: z.array(taskEntityId),
  label_ids: z.array(taskEntityId),
  sprint_number: z.int().check(z.positive()),
  story_point: points,
  position: nonnegative,
  due_date: z.nullable(timestamp),
  is_archived: z.boolean(),
  is_completed: z.boolean(),
};
export const updateTaskSchema = z
  .partial(z.strictObject(writableCard))
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply a task change.'));
export const createTaskSchema = z.strictObject({
  board_list_id: writableCard.board_list_id,
  title: writableCard.title,
  description: z.optional(writableCard.description),
  priority: z.optional(writableCard.priority),
  assignee_ids: z.optional(writableCard.assignee_ids),
  label_ids: z.optional(writableCard.label_ids),
  sprint_number: z.optional(writableCard.sprint_number),
  story_point: z.optional(writableCard.story_point),
  position: z.optional(writableCard.position),
  due_date: z.optional(writableCard.due_date),
  is_archived: z.optional(writableCard.is_archived),
  is_completed: z.optional(writableCard.is_completed),
});
const itemFields = {
  content: z.string().check(z.trim(), z.minLength(1), z.maxLength(500)),
  story_point: points,
  is_completed: z.boolean(),
};
export const createChecklistItemSchema = z.strictObject({
  content: itemFields.content,
  story_point: z.optional(points),
  is_completed: z.optional(z.boolean()),
});
export const updateChecklistItemSchema = z
  .partial(z.strictObject(itemFields))
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply an item change.'));
export const checklistTitleSchema = z.strictObject({
  title: z.string().check(z.trim(), z.minLength(1), z.maxLength(255)),
});
export const commentInputSchema = z.strictObject({
  content: z.string().check(z.trim(), z.minLength(1)),
});
export const taskCommentSchema = z.object({
  id: taskEntityId,
  user_id: taskEntityId,
  display_name: z.string(),
  content: z.string(),
  created_at: timestamp,
  updated_at: timestamp,
});
export type TaskSummaryDto = z.infer<typeof taskSummarySchema>;
export type TaskDetailDto = z.infer<typeof taskDetailSchema>;
export type TaskChecklistDto = z.infer<typeof taskChecklistSchema>;
export type TaskCommentDto = z.infer<typeof taskCommentSchema>;
export type TaskLabelDto = z.infer<typeof taskLabelSchema>;
export type TaskAttachmentDto = z.infer<typeof taskAttachmentSchema>;
export type CreateTaskDto = z.infer<typeof createTaskSchema>;
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;
export type ChecklistItemInput = z.infer<typeof createChecklistItemSchema>;
export type ChecklistItemChanges = z.infer<typeof updateChecklistItemSchema>;
