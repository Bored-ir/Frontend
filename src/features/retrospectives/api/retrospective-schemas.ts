import { z } from 'zod/mini';

const id = z.int().check(z.positive());
const position = z.int().check(z.minimum(0), z.maximum(2147483647));
const timestamp = z.iso.datetime({ offset: true });
const user = z.object({ id, display_name: z.string() });
const reaction = z.enum(['like', 'dislike']);
const uniqueIds = z.array(id).check(z.refine((ids) => new Set(ids).size === ids.length));

export const entrySchema = z.object({
  id,
  retrospective_list: id,
  content: z.string(),
  created_by: z.nullable(id),
  can_delete: z.boolean(),
  is_anonymous: z.boolean(),
  is_visible: z.boolean(),
  is_initial: z.boolean(),
  status: z.enum(['pending', 'accepted', 'rejected']),
  position,
  created_at: timestamp,
  published_by: z.nullable(user),
  published_at: z.nullable(timestamp),
  reactions: z.object({
    like: z.int().check(z.nonnegative()),
    dislike: z.int().check(z.nonnegative()),
  }),
  reaction_users: z.object({ like: z.array(user), dislike: z.array(user) }),
  my_reaction: z.nullable(reaction),
});

export const listSchema = z
  .object({
    id,
    retrospective: id,
    name: z.string().check(z.maxLength(100)),
    description: z.string(),
    position,
    is_archived: z.boolean(),
    entries: z.array(entrySchema),
    created_at: timestamp,
  })
  .check(
    z.refine(
      (list) =>
        list.entries.every((entry) => entry.retrospective_list === list.id) &&
        new Set(list.entries.map((entry) => entry.id)).size === list.entries.length,
    ),
  );

const settings = {
  sprint_number: id,
  sprint_date: z.nullable(z.iso.date()),
  title: z.string().check(z.maxLength(255)),
  summary: z.string(),
  is_visible: z.boolean(),
  is_editable: z.boolean(),
  list_manager_ids: uniqueIds,
};

export const retrospectiveSchema = z
  .object({
    ...settings,
    // The generated read schema allows legacy sprint zero records in the collection.
    sprint_number: z.int().check(z.nonnegative()),
    id,
    board: id,
    created_by: id,
    lists: z.array(listSchema),
    created_at: timestamp,
    updated_at: timestamp,
  })
  .check(
    z.refine(
      (retro) =>
        retro.lists.every((list) => list.retrospective === retro.id) &&
        new Set(retro.lists.map((list) => list.id)).size === retro.lists.length,
    ),
  );

export const settingsPatch = z.partial(z.strictObject(settings));
export const createRetro = z.required(settingsPatch, { sprint_number: true });
export const renameList = z.strictObject({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(100)),
});
export const createList = z.extend(renameList, {
  description: z.optional(z.string()),
  initial_comment: z.string().check(z.trim(), z.minLength(1)),
  position: z.optional(position),
});
export const createEntry = z.strictObject({
  content: z.string().check(z.trim(), z.minLength(1)),
  is_anonymous: z.optional(z.boolean()),
  position: z.optional(position),
});
export const reviewEntry = z
  .strictObject({
    status: z.optional(z.enum(['accepted', 'rejected'])),
    is_visible: z.optional(z.boolean()),
  })
  .check(z.refine((body) => body.status !== undefined || body.is_visible !== undefined));
export const reorderEntries = z.strictObject({ entry_ids: uniqueIds });
export const setReaction = z.strictObject({ reaction });
export const reactionAck = z.object({ entry_id: id, reaction });

export type Retro = z.infer<typeof retrospectiveSchema>;
export type RetroList = z.infer<typeof listSchema>;
export type RetroEntry = z.infer<typeof entrySchema>;
export type RetroSettings = z.infer<typeof settingsPatch>;
