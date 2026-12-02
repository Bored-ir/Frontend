import { z } from 'zod';

const id = z.int().positive();
const count = z.int().nonnegative();
const points = z.number().nonnegative();
const percent = points.max(100);
const date = z.iso.date();
const timestamp = z.iso.datetime({ offset: true });
const accessState = z.enum(['editable', 'view_only', 'disabled']);

export const burndownFilters = z
  .strictObject({
    member_id: id.optional(),
    date_from: date.optional(),
    date_to: date.optional(),
  })
  .refine(({ date_from, date_to }) => !date_from || !date_to || date_from <= date_to);
export type BurndownFilters = z.infer<typeof burndownFilters>;

export const reportInput = z.strictObject({
  report_date: date,
  estimated: count.nullable().optional(),
  done: count.nullable().optional(),
  description: z.string().max(10000).optional(),
});
export const reportSchema = z.object({
  id,
  report_date: date,
  member_id: id,
  member_name: z.string(),
  estimated: count.nullable(),
  done: count.nullable(),
  description: z.string().max(10000),
});
export const accessInput = z.strictObject({ sprint_number: id, access_state: accessState });
export const accessResponse = z.object({ ...accessInput.shape, board_id: id });
export const burndownSchema = z.object({
  board_id: id,
  sprint: z
    .object({
      number: id,
      is_current: z.boolean(),
      start_date: date,
      end_date: date,
      start_at: timestamp,
      end_at: timestamp,
      duration_days: id,
    })
    .refine((sprint) => sprint.start_date <= sprint.end_date),
  today: date,
  day_number: count,
  can_edit: z.boolean(),
  access_state: accessState,
  summary: z.object({
    total_cards: count,
    completed_cards: count,
    remaining_cards: count,
    total_story_points: points,
    completed_story_points: points,
    remaining_story_points: points,
    completed_cards_percentage: percent,
    completed_story_points_percentage: percent,
  }),
  members: z.array(z.object({ id, display_name: z.string() })),
  cards: z.array(
    z.object({
      id,
      card_number: id,
      title: z.string(),
      story_point: points.nullable(),
      is_completed: z.boolean(),
    }),
  ),
  entries: z.array(reportSchema),
});
export type Burndown = z.infer<typeof burndownSchema>;
export type BurndownReport = z.infer<typeof reportSchema>;
export type ReportInput = z.infer<typeof reportInput>;
export type BurndownAccess = z.infer<typeof accessState>;
