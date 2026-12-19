import { z } from 'zod';

export const entityId = z.number().int().positive().safe();
const count = z.number().int().nonnegative();
const timestamp = z.iso.datetime({ offset: true });
// Keep unknown numeric icons intact; the rendering registry supplies a fallback.
const iconId = z.number().int();
export const workspaceListSchema = z.object({
  id: entityId,
  name: z.string(),
  description: z.string(),
  icon_id: iconId,
  board_count: count,
  created_at: timestamp,
});
export const workspaceDetailSchema = workspaceListSchema.omit({ board_count: true }).extend({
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
  description: z.string().optional(),
  icon_id: iconId.optional(),
  workspace: entityId,
  owner: entityId,
  created_at: timestamp,
  updated_at: timestamp,
  current_sprint_number: count.optional(),
  sprint_started_at: timestamp.optional(),
  sprint_duration_days: count.optional(),
  sprint_capacity: count.nullable().optional(),
  category: z.string().optional(),
  is_active: z.boolean().optional(),
  is_archived: z.boolean().optional(),
  next_card_number: count.optional(),
  favorite_by: z.array(entityId).optional(),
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
    percentage: z.number().min(0).max(100),
  })
  .refine(
    (value) => value.completed_cards <= value.total_cards,
    'Completed cards exceed total cards.',
  );
// Validate the consumed projection. Timing/capacity fields are not used for workspace metrics.
export const statusSchema = z.object({
  board_id: entityId,
  board_name: z.string(),
  board_category: z.string().nullable(),
  sprint_number: count,
  board_progress: progressSchema,
  sprint_progress: progressSchema,
});
const activityScalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const activityValue = z.union([activityScalar, z.array(activityScalar)]).optional();
export const activitySchema = z.object({
  id: entityId,
  board_id: entityId,
  actor_id: entityId.nullable(),
  target_type: z.string().nullish(),
  target_id: entityId.nullish(),
  actor_display_name: z.string().nullable(),
  action: z.string(),
  field_name: z.string().optional(),
  old_value: activityValue,
  new_value: activityValue,
  description: z.string().optional(),
  created_at: timestamp,
});
export const activityPageSchema = z.object({
  count,
  limit: count,
  offset: count,
  results: z.array(activitySchema),
});
export const workspaceCreateSchema = z.object({
  name: z.string().trim().min(1, 'Enter a workspace name.').max(150),
  description: z.string().trim().optional(),
  icon_id: z.number().int().min(1).max(20).default(1),
});
export const boardCreateSchema = z.object({
  workspace_id: entityId,
  name: z.string().trim().min(1, 'Enter a board name.').max(255),
  description: z.string().trim().optional(),
  category: z.string().trim().max(100).optional(),
  sprint_duration_days: z.number().int().min(1).max(365).default(14),
  icon_id: z.number().int().min(1).max(20).default(1),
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
