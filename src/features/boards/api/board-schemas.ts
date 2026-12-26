import { taskSummarySchema as cardSchema } from '../../tasks/schemas';
import { z } from 'zod/mini';

export const integerId = z.int();
const nonnegative = z.int().check(z.nonnegative());
export const dateTime = z.iso.datetime({ offset: true });
export const prioritySchema = z.enum(['high', 'medium', 'low']);
export const boardSchema = z.object({
  id: integerId,
  workspace_id: integerId,
  name: z.string(),
  description: z.string(),
  owner: integerId,
  current_sprint_number: z.int(),
  sprint_started_at: dateTime,
  sprint_duration_days: z.int(),
  category: z.string(),
  icon_id: z.int().check(z.minimum(1), z.maximum(20)),
  cover_image_id: z.optional(z.nullable(z.int().check(z.minimum(1), z.maximum(20)))),
  // null/empty means no custom upload; a non-empty value means GET .../background/ is available.
  background_image_url: z.optional(z.nullable(z.string())),
  is_public: z.optional(z.boolean()),
  created_at: dateTime,
  updated_at: dateTime,
  is_archived: z.boolean(),
});
export { taskSummarySchema as cardSchema } from '../../tasks/schemas';
export const boardListSchema = z.object({
  id: integerId,
  name: z.string(),
  description: z.string(),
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
    icon_id: z.int().check(z.minimum(1), z.maximum(20)),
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
  labels: z.array(z.string()),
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
  calculated_current_sprint_number: z.optional(z.int().check(z.positive())),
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

// KarBoard uses member_id as the account user ID accepted by card assignment writes.
export const invitationPhoneSchema = z.string().check(z.length(11), z.regex(/^09[0-9]{9}$/));
export const invitationCreatedSchema = z.object({
  invitation_id: integerId.check(z.positive()),
  status: z.literal('pending'),
});

export const boardMemberSchema = z.object({
  member_id: integerId.check(z.positive()),
  display_name: z.string(),
  avatar: z.nullable(z.url()),
  avatar_color: z.string(),
  avatar_text_color: z.string(),
  bio: z.string(),
  skills: z.string(),
  role: z.string(),
  role_display: z.string(),
  joined_at: dateTime,
});
export type BoardMemberDto = z.infer<typeof boardMemberSchema>;

export const editableMemberRoleSchema = z.enum(['admin', 'observer']);
export type EditableMemberRole = z.infer<typeof editableMemberRoleSchema>;
export const updateMemberRoleSchema = z.strictObject({
  role: editableMemberRoleSchema,
});
export const updateBoardCoverSchema = z.strictObject({
  cover_image_id: z.nullable(z.int().check(z.minimum(1), z.maximum(20))),
});
export const updateBoardVisibilitySchema = z.strictObject({
  is_public: z.boolean(),
});
export const updateBoardSchema = z
  .strictObject({
    name: z.optional(z.string().check(z.trim(), z.minLength(1), z.maxLength(255))),
    description: z.optional(z.string()),
    category: z.optional(z.string().check(z.trim(), z.maxLength(100))),
    sprint_duration_days: z.optional(z.int().check(z.minimum(1), z.maximum(365))),
    is_archived: z.optional(z.boolean()),
    is_public: z.optional(z.boolean()),
  })
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply at least one board change.'));
export type UpdateBoardDto = z.infer<typeof updateBoardSchema>;
