import { z } from 'zod/mini';

export const entityId = z.int().check(z.positive());
const count = z.int().check(z.nonnegative());
const timestamp = z.iso.datetime({ offset: true });
// Keep unknown numeric icons intact; the rendering registry supplies a fallback.
const iconId = z.int();
export const workspaceListSchema = z.object({
  id: entityId,
  name: z.string(),
  description: z.string(),
  icon_id: iconId,
  board_count: count,
  created_at: timestamp,
});
export const workspaceDetailSchema = z.extend(z.omit(workspaceListSchema, { board_count: true }), {
  is_archived: z.boolean(),
  updated_at: timestamp,
});
export const dashboardItemSchema = z.object({
  id: entityId,
  name: z.string(),
  description: z.string(),
  icon_id: iconId,
  updated_at: timestamp,
  current_sprint_number: count,
  access_label: z.enum(['manageable', 'view_only']),
  total_people_count: count,
  other_people_count: count,
});
export const dashboardSchema = z.object({
  total_board_count: count,
  workspaces: z.array(
    z.object({
      workspace_name: z.string(),
      board_count: count,
      boards: z.array(dashboardItemSchema),
    }),
  ),
});
export const sidebarBoardSchema = z.object({
  id: entityId,
  name: z.string(),
  description: z.optional(z.string()),
  icon_id: z.optional(iconId),
  workspace: entityId,
  owner: entityId,
  created_at: timestamp,
  updated_at: timestamp,
  current_sprint_number: z.optional(count),
  sprint_started_at: z.optional(timestamp),
  sprint_duration_days: z.optional(count),
  sprint_capacity: z.optional(z.nullable(count)),
  category: z.optional(z.string()),
  is_active: z.optional(z.boolean()),
  is_archived: z.optional(z.boolean()),
  next_card_number: z.optional(count),
  favorite_by: z.optional(z.array(entityId)),
});
export const boardSchema = z.object({
  id: entityId,
  workspace_id: entityId,
  name: z.string(),
  description: z.string(),
  owner: entityId,
  current_sprint_number: count,
  sprint_started_at: timestamp,
  sprint_duration_days: count,
  category: z.string(),
  icon_id: iconId,
  created_at: timestamp,
  updated_at: timestamp,
  is_archived: z.boolean(),
});
export const progressSchema = z
  .object({
    total_cards: count,
    completed_cards: count,
    percentage: z.number().check(z.minimum(0), z.maximum(100)),
  })
  .check(
    z.refine(
      (value) => value.completed_cards <= value.total_cards,
      'Completed cards exceed total cards.',
    ),
  );
// Validate the consumed projection. Timing/capacity fields are not used for workspace metrics.
export const statusSchema = z.object({
  board_id: entityId,
  board_name: z.string(),
  board_category: z.nullable(z.string()),
  sprint_number: count,
  board_progress: progressSchema,
  sprint_progress: progressSchema,
});
const activityScalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const activityValue = z.optional(z.union([activityScalar, z.array(activityScalar)]));
export const activitySchema = z.object({
  id: entityId,
  board_id: entityId,
  actor_id: z.nullable(entityId),
  target_type: z.nullish(z.string()),
  target_id: z.nullish(entityId),
  actor_display_name: z.nullable(z.string()),
  action: z.string(),
  field_name: z.optional(z.string()),
  old_value: activityValue,
  new_value: activityValue,
  description: z.optional(z.string()),
  created_at: timestamp,
});
export const activityPageSchema = z.object({
  count,
  limit: count,
  offset: count,
  results: z.array(activitySchema),
});
export const workspaceCreateSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(1, 'Enter a workspace name.'), z.maxLength(150)),
  description: z.optional(z.string().check(z.trim())),
  icon_id: z._default(z.int().check(z.minimum(1), z.maximum(20)), 1),
});
export const boardCreateSchema = z.object({
  workspace_id: entityId,
  name: z.string().check(z.trim(), z.minLength(1, 'Enter a board name.'), z.maxLength(255)),
  description: z.optional(z.string().check(z.trim())),
  category: z.optional(z.string().check(z.trim(), z.maxLength(100))),
  sprint_duration_days: z._default(z.int().check(z.minimum(1), z.maximum(365)), 14),
  icon_id: z._default(z.int().check(z.minimum(1), z.maximum(20)), 1),
});
export type WorkspaceListDto = z.infer<typeof workspaceListSchema>;
export type WorkspaceDetailDto = z.infer<typeof workspaceDetailSchema>;
export type DashboardItemDto = z.infer<typeof dashboardItemSchema>;
export type SidebarBoardDto = z.infer<typeof sidebarBoardSchema>;
export type BoardDto = z.infer<typeof boardSchema>;
export type BoardStatus = z.infer<typeof statusSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type CreateWorkspacePayload = z.input<typeof workspaceCreateSchema>;
export type CreateBoardPayload = z.input<typeof boardCreateSchema>;
