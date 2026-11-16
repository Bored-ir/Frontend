import { z } from 'zod/mini';
import { taskPriorityValues } from '../../../shared/lib/task-priority';

export const integerId = z.int();
const nonnegative = z.int().check(z.nonnegative());
export const dateTime = z.iso.datetime({ offset: true });
export const prioritySchema = z.enum(taskPriorityValues);
export const listTypeSchema = z.enum(['todo', 'in_progress', 'review', 'done', 'custom']);
export const boardSchema = z.object({
  id: integerId,
  workspace_id: integerId,
  name: z.string(),
  description: z.string(),
  owner: integerId,
  current_sprint_number: z.int(),
  sprint_duration_days: z.int(),
  category: z.string(),
  background_color: z.optional(z.string()),
  created_at: dateTime,
  updated_at: dateTime,
  is_archived: z.boolean(),
});
const userSummary = z.object({ id: integerId, display_name: z.string() });
export const cardSchema = z.object({
  id: integerId,
  title: z.string(),
  description: z.string(),
  created_by_user: userSummary,
  assignee: z.nullable(userSummary),
  category: z.string(),
  priority: prioritySchema,
  priority_display: z.string(),
  story_point: z.nullable(nonnegative),
  sprint_number: z.nullable(z.int()),
  position: nonnegative,
  due_date: z.nullable(dateTime),
  created_at: dateTime,
  updated_at: dateTime,
  completed_at: z.nullable(dateTime),
  is_completed: z.string(),
  done_label: z.string(),
  checklist_count: z.string(),
  checklist_items_total: z.string(),
  checklist_items_completed: z.string(),
  checklist_progress_percentage: z.string(),
  task_duration_seconds: z.string(),
  elapsed_seconds: z.string(),
  time_remaining_seconds: z.string(),
  is_overdue: z.string(),
});
export const boardListSchema = z.object({
  id: integerId,
  name: z.string(),
  description: z.string(),
  list_type: z.optional(listTypeSchema),
  list_type_display: z.optional(z.string()),
  position: nonnegative,
  color: z.string(),
  created_at: dateTime,
  updated_at: dateTime,
  cards: z.array(cardSchema),
});
export const kanbanSchema = z.object({
  board: z.object({
    id: integerId,
    name: z.string(),
    category: z.string(),
    created_at: dateTime,
    current_sprint_number: z.int(),
    sprint_duration_days: z.int(),
    sprint_capacity: z.nullable(nonnegative),
    is_active: z.boolean(),
  }),
  lists: z.array(boardListSchema),
});
export const filterOptionsSchema = z.object({
  board_id: integerId,
  board_name: z.string(),
  board_category: z.nullable(z.string()),
  priorities: z.array(z.object({ value: prioritySchema, label: z.string() })),
  categories: z.optional(z.array(z.string())),
  story_points: z.array(nonnegative),
});
const progress = z.object({
  total_cards: nonnegative,
  completed_cards: nonnegative,
  percentage: z.number(),
});
export const boardStatusSchema = z.object({
  board_id: integerId,
  board_name: z.string(),
  board_category: z.nullable(z.string()),
  board_created_at: dateTime,
  sprint_number: z.int(),
  sprint_duration_days: z.int(),
  sprint_start_at: z.nullable(dateTime),
  elapsed_seconds: z.int(),
  elapsed_days: z.int(),
  sprint_day: z.nullable(z.int()),
  remaining_days: z.int(),
  elapsed_percentage: z.number(),
  is_sprint_overdue: z.boolean(),
  sprint_progress: progress,
  board_progress: progress,
  capacity: z.object({
    capacity: z.nullable(nonnegative),
    cards_in_sprint: nonnegative,
    remaining_capacity: z.nullable(z.int()),
    over_capacity_by: z.nullable(z.int()),
    percentage: z.nullable(z.number()),
  }),
});
export const createListSchema = z.strictObject({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(255)),
  description: z.optional(z.string()),
  position: z.optional(nonnegative),
  color: z.optional(z.string().check(z.maxLength(7))),
});
export const updateListSchema = z
  .strictObject({
    name: z.optional(z.string().check(z.trim(), z.minLength(1), z.maxLength(255))),
    position: z.optional(nonnegative),
  })
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply a list name or position.'));
export type BoardDto = z.infer<typeof boardSchema>;
export type CardDto = z.infer<typeof cardSchema>;
export type BoardListDto = z.infer<typeof boardListSchema>;
export type KanbanDto = z.infer<typeof kanbanSchema>;
export type BoardStatus = z.infer<typeof boardStatusSchema>;
export type BoardFilterOptions = z.infer<typeof filterOptionsSchema>;
export type CreateListDto = z.infer<typeof createListSchema>;
export type UpdateListDto = z.infer<typeof updateListSchema>;

/** Responses allow additive fields, but never coerce known fields or log private payloads. */
export function parseResponse<T>(schema: z.ZodMiniType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const paths = result.error.issues.map((issue) => issue.path.join('.') || 'response').join(', ');
    throw new Error(
      `Unexpected API response fields: ${paths}. Please report this contract mismatch.`,
    );
  }
  return result.data;
}

export const workspaceSchema = z.object({
  id: integerId,
  name: z.string(),
  description: z.string(),
  icon_id: z.int().check(z.minimum(1), z.maximum(20)),
  is_archived: z.boolean(),
  created_at: dateTime,
  updated_at: dateTime,
});
export type WorkspaceDto = z.infer<typeof workspaceSchema>;
