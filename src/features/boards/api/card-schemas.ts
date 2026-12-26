import { z } from 'zod/mini';
import { dateTime, integerId, prioritySchema } from './board-schemas';

const nonnegative = z.int().check(z.nonnegative());
const userSummary = z.object({ id: integerId, display_name: z.string() });
const labelSummary = z.object({ id: integerId, name: z.string() });

/** Live API PriorityEnum is high|medium|low; keep shared prioritySchema for forward compatibility. */
export const apiPrioritySchema = z.enum(['high', 'medium', 'low']);

export const checklistItemSchema = z.object({
  id: integerId,
  content: z.string(),
  story_point: z.nullable(nonnegative),
  is_completed: z.boolean(),
  position: nonnegative,
  completed_by_user: z.nullable(integerId),
  completed_at: z.nullable(dateTime),
  created_at: dateTime,
});

export const cardChecklistSchema = z.object({
  id: integerId,
  title: z.string(),
  items: z.array(checklistItemSchema),
  created_at: dateTime,
});

export const commentSchema = z.object({
  id: integerId,
  user_id: integerId,
  display_name: z.string(),
  content: z.string(),
  created_at: dateTime,
  updated_at: dateTime,
});

export const cardLabelSchema = z.object({
  id: integerId,
  name: z.string(),
  color: z.optional(z.string().check(z.minLength(7), z.maxLength(7))),
});

export const boardMemberSchema = z.object({
  member_id: integerId,
  display_name: z.string(),
  avatar: z.nullable(z.string()),
  avatar_color: z.string(),
  avatar_text_color: z.string(),
  bio: z.string(),
  skills: z.string(),
  role: z.string(),
  role_display: z.string(),
  joined_at: dateTime,
});

/** GET /api/boards/{board_id}/cards/ — list payloads omit several Card timestamps. */
export const boardCardListItemSchema = z.object({
  id: integerId,
  board_id: integerId,
  card_number: z.optional(integerId),
  board_list_id: integerId,
  title: z.string(),
  is_archived: z.optional(z.boolean()),
  sprint_number: z.optional(z.nullable(z.int())),
});

export const detailCardSchema = z.object({
  id: integerId,
  board_id: integerId,
  card_number: integerId,
  board_list_id: integerId,
  title: z.string(),
  description: z.string(),
  priority: prioritySchema,
  assignees: z.array(userSummary),
  labels: z.array(labelSummary),
  sprint_number: z.nullable(z.int()),
  story_point: z.nullable(nonnegative),
  position: nonnegative,
  due_date: z.nullable(dateTime),
  completed_at: z.nullable(dateTime),
  is_archived: z.boolean(),
  // Live Card embeds `checklists`; keep singular optional for older fixtures.
  checklist: z.optional(z.nullable(cardChecklistSchema)),
  checklists: z.optional(z.array(cardChecklistSchema)),
  created_at: dateTime,
  updated_at: dateTime,
});

export const createCardSchema = z.strictObject({
  board_list_id: integerId,
  title: z.string().check(z.trim(), z.minLength(1)),
  description: z.optional(z.string()),
  priority: z.optional(apiPrioritySchema),
  assignee_ids: z.optional(z.array(integerId)),
  label_ids: z.optional(z.array(integerId)),
  sprint_number: z.optional(z.int()),
  story_point: z.optional(z.nullable(nonnegative)),
  position: z.optional(nonnegative),
  due_date: z.optional(z.nullable(dateTime)),
  is_archived: z.optional(z.boolean()),
});

export const patchCardSchema = z
  .strictObject({
    board_list_id: z.optional(integerId),
    title: z.optional(z.string().check(z.trim(), z.minLength(1))),
    description: z.optional(z.string()),
    priority: z.optional(apiPrioritySchema),
    assignee_ids: z.optional(z.array(integerId)),
    label_ids: z.optional(z.array(integerId)),
    sprint_number: z.optional(z.nullable(z.int())),
    story_point: z.optional(z.nullable(nonnegative)),
    position: z.optional(nonnegative),
    due_date: z.optional(z.nullable(dateTime)),
    is_archived: z.optional(z.boolean()),
  })
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply at least one card field.'));

export const createChecklistSchema = z.strictObject({
  title: z.string().check(z.trim(), z.minLength(1)),
});
export const patchChecklistSchema = z.strictObject({
  title: z.string().check(z.trim(), z.minLength(1)),
});
export const createChecklistItemSchema = z.strictObject({
  content: z.string().check(z.trim(), z.minLength(1)),
  story_point: z.optional(z.nullable(nonnegative)),
  is_completed: z.optional(z.boolean()),
});
export const patchChecklistItemSchema = z
  .strictObject({
    content: z.optional(z.string().check(z.trim(), z.minLength(1))),
    story_point: z.optional(z.nullable(nonnegative)),
    is_completed: z.optional(z.boolean()),
  })
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply at least one item field.'));

export const commentRequestSchema = z.strictObject({
  content: z.string().check(z.trim(), z.minLength(1)),
});
export const patchCommentSchema = z.strictObject({
  content: z.string().check(z.trim(), z.minLength(1)),
});
export const createLabelSchema = z.strictObject({
  name: z.string().check(z.trim(), z.minLength(1)),
  color: z.optional(z.string().check(z.minLength(7), z.maxLength(7))),
});
export const patchLabelSchema = z
  .strictObject({
    name: z.optional(z.string().check(z.trim(), z.minLength(1))),
    color: z.optional(z.string().check(z.minLength(7), z.maxLength(7))),
  })
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply a label change.'));

export type BoardCardListItemDto = z.infer<typeof boardCardListItemSchema>;
export type DetailCardDto = z.infer<typeof detailCardSchema>;
export type CardChecklistDto = z.infer<typeof cardChecklistSchema>;
export type ChecklistItemDto = z.infer<typeof checklistItemSchema>;
export type CommentDto = z.infer<typeof commentSchema>;
export type CardLabelDto = z.infer<typeof cardLabelSchema>;
export type BoardMemberDto = z.infer<typeof boardMemberSchema>;
export type CreateCardDto = z.infer<typeof createCardSchema>;
export type PatchCardDto = z.infer<typeof patchCardSchema>;
