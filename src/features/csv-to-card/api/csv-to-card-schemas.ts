import { z } from 'zod/mini';
import {
  dateTime,
  integerId,
  parseResponse,
  prioritySchema,
} from '../../../features/boards/api/board-schemas';

const importedLabelSchema = z.object({
  id: z.nullable(integerId),
  name: z.string(),
  color: z.nullable(z.string()),
});
const importedPersonSchema = z.object({ id: integerId, display_name: z.string() });

export const importedCardSchema = z.object({
  id: integerId,
  board_id: integerId,
  title: z.string(),
  description: z.string(),
  priority: prioritySchema,
  story_point: z.nullable(z.int()),
  due_date: z.nullable(dateTime),
  label_names: z.array(z.string()),
  labels: z.array(importedLabelSchema),
  checklist_items: z.array(z.string()),
  assignees: z.array(importedPersonSchema),
  position: z.int(),
  created_at: dateTime,
  updated_at: dateTime,
});

export const importedCardPatchSchema = z
  .strictObject({
    title: z.optional(z.string()),
    description: z.optional(z.string()),
    priority: z.optional(prioritySchema),
    story_point: z.optional(z.nullable(z.int())),
    due_date: z.optional(z.nullable(dateTime)),
    label_ids: z.optional(z.array(integerId)),
    label_names: z.optional(z.array(z.string())),
    checklist_items: z.optional(z.array(z.string())),
    assignee_ids: z.optional(z.array(integerId)),
  })
  .check(z.refine((value) => Object.keys(value).length > 0, 'Supply at least one field.'));

export const importedRowErrorSchema = z.object({
  line: z.int(),
  field: z.string(),
  message: z.string(),
});
export const importedSkippedRowSchema = z.object({
  line: z.int(),
  title: z.string(),
  reason: z.string(),
});
export const importResultSchema = z.object({
  imported_count: z.int(),
  error_count: z.int(),
  skipped_count: z.int(),
  skipped: z.array(importedSkippedRowSchema),
  errors: z.array(importedRowErrorSchema),
  imported_cards: z.array(importedCardSchema),
});
export const boardRoleSchema = z.object({
  board_id: integerId,
  role: z.string(),
  can_manage: z.boolean(),
});
export const importedCardsSchema = z.array(importedCardSchema);
export const transferResultSchema = z.object({
  transferred_count: z.int(),
  cards: z.array(z.unknown()),
});

export type ImportedCard = z.infer<typeof importedCardSchema>;
export type ImportedCardPatch = z.infer<typeof importedCardPatchSchema>;
export type ImportedRowError = z.infer<typeof importedRowErrorSchema>;
export type ImportedSkippedRow = z.infer<typeof importedSkippedRowSchema>;
export type ImportResult = z.infer<typeof importResultSchema>;
export type BoardRole = z.infer<typeof boardRoleSchema>;

export { parseResponse };
