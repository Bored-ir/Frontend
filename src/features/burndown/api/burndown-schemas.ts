import { z } from 'zod/mini';

const id = z.int().check(z.positive());
const count = z.int().check(z.nonnegative());
const points = z.number().check(z.nonnegative());
const percent = points.check(z.maximum(100));
const date = z.iso.date();
const timestamp = z.iso.datetime({ offset: true });
const accessState = z.enum(['editable', 'view_only', 'disabled']);

export const burndownFilters = z
  .strictObject({
    member_id: z.optional(id),
    date_from: z.optional(date),
    date_to: z.optional(date),
  })
  .check(z.refine(({ date_from, date_to }) => !date_from || !date_to || date_from <= date_to));
export type BurndownFilters = z.infer<typeof burndownFilters>;

export const reportInput = z.strictObject({
  report_date: date,
  estimated: z.optional(z.nullable(count)),
  done: z.optional(z.nullable(count)),
  description: z.optional(z.string().check(z.maxLength(10000))),
});
export const reportSchema = z.object({
  id,
  report_date: date,
  member_id: id,
  member_name: z.string(),
  estimated: z.nullable(count),
  done: z.nullable(count),
  description: z.string().check(z.maxLength(10000)),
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
    .check(z.refine((sprint) => sprint.start_date <= sprint.end_date)),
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
      story_point: z.nullable(points),
      is_completed: z.boolean(),
    }),
  ),
  entries: z.array(reportSchema),
});
export type Burndown = z.infer<typeof burndownSchema>;
export type BurndownReport = z.infer<typeof reportSchema>;
export type ReportInput = z.infer<typeof reportInput>;
export type BurndownAccess = z.infer<typeof accessState>;
