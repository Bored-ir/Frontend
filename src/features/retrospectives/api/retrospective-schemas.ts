import { z } from 'zod';

const id = z.int().positive();
const position = z.int().min(0).max(2147483647);
const timestamp = z.iso.datetime({ offset: true });
const user = z.object({ id, display_name: z.string() });
const reaction = z.enum(['like', 'dislike']);
const uniqueIds = z.array(id).refine((ids) => new Set(ids).size === ids.length);

export const entrySchema = z.object({
  id,
  retrospective_list: id,
  content: z.string(),
  created_by: id.nullable(),
  can_delete: z.boolean(),
  is_anonymous: z.boolean(),
  is_visible: z.boolean(),
  is_initial: z.boolean(),
  status: z.enum(['pending', 'accepted', 'rejected']),
  position,
  created_at: timestamp,
  published_by: user.nullable(),
  published_at: timestamp.nullable(),
  reactions: z.object({ like: z.int().nonnegative(), dislike: z.int().nonnegative() }),
  reaction_users: z.object({ like: z.array(user), dislike: z.array(user) }),
  my_reaction: reaction.nullable(),
});

export const listSchema = z
  .object({
    id,
    retrospective: id,
    name: z.string().max(100),
    description: z.string(),
    position,
    is_archived: z.boolean(),
    entries: z.array(entrySchema),
    created_at: timestamp,
  })
  .refine(
    (list) =>
      list.entries.every((entry) => entry.retrospective_list === list.id) &&
      new Set(list.entries.map((entry) => entry.id)).size === list.entries.length,
  );

const settings = {
  sprint_number: id,
  sprint_date: z.iso.date().nullable(),
  title: z.string().max(255),
  summary: z.string(),
  is_visible: z.boolean(),
  is_editable: z.boolean(),
  list_manager_ids: uniqueIds,
};

export const retrospectiveSchema = z
  .object({
    ...settings,
    // The generated read schema allows legacy sprint zero records in the collection.
    sprint_number: z.int().nonnegative(),
    id,
    board: id,
    created_by: id,
    lists: z.array(listSchema),
    created_at: timestamp,
    updated_at: timestamp,
  })
  .refine(
    (retro) =>
      retro.lists.every((list) => list.retrospective === retro.id) &&
      new Set(retro.lists.map((list) => list.id)).size === retro.lists.length,
  );

export const settingsPatch = z.strictObject(settings).partial();
export const createRetro = settingsPatch.required({ sprint_number: true });
export const renameList = z.strictObject({ name: z.string().trim().min(1).max(100) });
export const createList = renameList.extend({
  description: z.string().optional(),
  initial_comment: z.string().trim().min(1),
  position: position.optional(),
});
export const createEntry = z.strictObject({
  content: z.string().trim().min(1),
  is_anonymous: z.boolean().optional(),
  position: position.optional(),
});
export const reviewEntry = z
  .strictObject({
    status: z.enum(['accepted', 'rejected']).optional(),
    is_visible: z.boolean().optional(),
  })
  .refine((body) => body.status !== undefined || body.is_visible !== undefined);
export const reorderEntries = z.strictObject({ entry_ids: uniqueIds });
export const setReaction = z.strictObject({ reaction });
export const reactionAck = z.object({ entry_id: id, reaction });

export type Retro = z.infer<typeof retrospectiveSchema>;
export type RetroList = z.infer<typeof listSchema>;
export type RetroEntry = z.infer<typeof entrySchema>;
export type RetroSettings = z.infer<typeof settingsPatch>;
