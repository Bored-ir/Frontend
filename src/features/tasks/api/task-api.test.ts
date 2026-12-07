import { afterEach, expect, test, vi } from 'vitest';
import * as http from '../../../shared/api/http';
import { taskApi } from './task-api';
import {
  createTaskSchema,
  updateTaskSchema,
  taskDetailSchema,
  taskSummarySchema,
} from './task-schemas';
import { taskChangesDto, mapTaskDetail } from './task-adapters';
import { mapCard } from '../../boards/api/board-adapters';
import { testCard, testTime } from '../../boards/api/board-test-fixtures';
const card = { ...testCard, board_id: 42, board_list_id: 6 };
const detail = { ...card, checklist: null };
afterEach(() => vi.restoreAllMocks());
test('card writes use the card endpoint, validate inputs and preserve omitted assignments', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(detail);
  await taskApi.create(42, { title: 'New', board_list_id: 6, assignee_ids: [10], label_ids: [2] });
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/42/cards/',
    expect.objectContaining({
      method: 'POST',
      body: { title: 'New', board_list_id: 6, assignee_ids: [10], label_ids: [2] },
    }),
  );
  const changes = taskChangesDto({ description: 'Updated' });
  expect(changes).toEqual({ description: 'Updated' });
  await taskApi.update(42, 10001, changes);
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/',
    expect.objectContaining({ method: 'PATCH', body: changes }),
  );
  expect(taskChangesDto({ assigneeIds: [] })).toEqual({ assignee_ids: [] });
  expect(updateTaskSchema.safeParse({ completed_at: '2026-11-17T00:00:00Z' }).success).toBe(false);
  expect(
    createTaskSchema.safeParse({ title: 'New', board_list_id: 6, story_point: 0 }).success,
  ).toBe(false);
  expect(taskDetailSchema.safeParse({ ...detail, assignees: '10' }).success).toBe(false);
});
test('rejects wrong card and board identities instead of updating another resource', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue({ ...detail, board_id: 99 });
  await expect(taskApi.detail(42, 10001)).rejects.toThrow('identity');
  request.mockResolvedValue({ ...detail, id: 77 });
  await expect(taskApi.update(42, 10001, { title: 'Update' })).rejects.toThrow('identity');
});
test('checklists and comments use separate validated endpoints and propagate denials', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockRejectedValue(new Error('Denied'));
  await expect(taskApi.addItem(15, { content: 'Retry' })).rejects.toThrow('Denied');
  expect(request).toHaveBeenCalledWith(
    '/api/boards/checklists/15/items/',
    expect.objectContaining({ method: 'POST', body: { content: 'Retry' } }),
  );
  await expect(taskApi.addComment(10001, '')).rejects.toThrow();
  request.mockResolvedValue(undefined);
  await taskApi.remove(10001);
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/',
    expect.objectContaining({ method: 'DELETE' }),
  );
  await taskApi.removeComment(9);
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/comments/9/',
    expect.objectContaining({ method: 'DELETE' }),
  );
  request.mockResolvedValue({ detail: 'Deleted' });
  await expect(taskApi.removeComment(9)).resolves.toBeUndefined();
  request.mockRejectedValue(new Error('Denied'));
  await expect(taskApi.removeComment(9)).rejects.toThrow('Denied');
});

test('consumes documented card and checklist success shapes with omitted metadata', async () => {
  const { created_at, updated_at, ...exampleCard } = detail;
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(exampleCard);
  await expect(taskApi.detail(42, 10001)).resolves.toMatchObject({ id: 10001, checklist: null });
  await expect(taskApi.create(42, { title: 'New', board_list_id: 6 })).resolves.toMatchObject({
    id: 10001,
  });
  const saved = await taskApi.update(42, 10001, { title: 'Updated' });
  expect(mapTaskDetail(saved, mapCard(testCard, 6))).toMatchObject({
    createdAt: created_at,
    updatedAt: updated_at,
  });
  request.mockResolvedValue({ ...exampleCard, updated_at: 'invalid' });
  await expect(taskApi.detail(42, 10001)).rejects.toThrow('unexpected response');

  const item = {
    id: 21,
    content: 'Run retry tests',
    story_point: 1,
    is_completed: false,
    position: 0,
  };
  request.mockResolvedValue(item);
  await expect(taskApi.addItem(15, { content: item.content })).resolves.toEqual(item);
  request.mockResolvedValue({ ...item, completed_by_user: '3' });
  await expect(taskApi.addItem(15, { content: item.content })).rejects.toThrow(
    'unexpected response',
  );
});

test('accepts card creation with the current checklist collection', async () => {
  const request = vi
    .spyOn(http, 'apiRequest')
    .mockResolvedValue({ ...card, checklists: [], attachments: [] });
  await expect(taskApi.create(42, { title: 'New', board_list_id: 6 })).resolves.toMatchObject({
    id: card.id,
    checklist: null,
  });

  const checklist = { id: 15, title: 'Steps', items: [], created_at: testTime };
  request.mockResolvedValue({ ...card, checklists: [checklist] });
  await expect(taskApi.detail(42, card.id)).resolves.toMatchObject({ checklist });

  request.mockResolvedValue({ ...card, checklists: [{ ...checklist, id: '15' }] });
  await expect(taskApi.detail(42, card.id)).rejects.toThrow('unexpected response');
});

test('completion and reopening write only the boolean and preserve canonical timestamps', async () => {
  const completed = { ...detail, is_completed: true, completed_at: testTime };
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(completed);
  expect(
    createTaskSchema.parse({ title: 'Complete', board_list_id: 6, is_completed: true })
      .is_completed,
  ).toBe(true);
  const result = await taskApi.update(42, 10001, { is_completed: true });
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/',
    expect.objectContaining({ body: { is_completed: true } }),
  );
  expect(mapTaskDetail(result, mapCard(testCard, 6))).toMatchObject({
    isCompleted: true,
    completedAt: testTime,
    columnId: '6',
  });
  request.mockResolvedValue({ ...detail, is_completed: false, completed_at: null });
  const reopened = await taskApi.update(42, 10001, { is_completed: false });
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/',
    expect.objectContaining({ body: { is_completed: false } }),
  );
  expect(mapTaskDetail(reopened, mapCard(testCard, 6))).toMatchObject({
    isCompleted: false,
    completedAt: null,
    columnId: '6',
  });
  // A timestamp is metadata, not a substitute for the documented boolean.
  expect(
    mapTaskDetail(
      taskDetailSchema.parse({ ...completed, is_completed: false }),
      mapCard(testCard, 6),
    ).isCompleted,
  ).toBe(false);
});
test('card moves preserve completion and omitted assignments; explicit empty assignments clear', async () => {
  const request = vi
    .spyOn(http, 'apiRequest')
    .mockResolvedValue({ ...detail, board_list_id: 7, is_completed: false });
  const result = await taskApi.update(42, 10001, taskChangesDto({ columnId: '7' }));
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/',
    expect.objectContaining({ body: { board_list_id: 7 } }),
  );
  expect(mapTaskDetail(result, mapCard(testCard, 6))).toMatchObject({
    columnId: '7',
    isCompleted: false,
    assigneeIds: ['10', '11'],
  });
  request.mockResolvedValue({ ...detail, assignees: [] });
  const cleared = await taskApi.update(42, 10001, taskChangesDto({ assigneeIds: [] }));
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/',
    expect.objectContaining({ body: { assignee_ids: [] } }),
  );
  expect(cleared.assignees).toEqual([]);
});

test('omitted optional detail fields preserve known metadata while explicit nulls clear it', () => {
  const previous = { ...mapCard(testCard, 6), isCompleted: true };
  const parsed = taskDetailSchema.parse({
    ...detail,
    description: undefined,
    priority: undefined,
    story_point: undefined,
    due_date: undefined,
    is_completed: undefined,
  });
  expect(mapTaskDetail(parsed, previous)).toMatchObject({
    description: previous.description,
    priority: previous.priority,
    points: previous.points,
    dueDate: previous.dueDate,
    isCompleted: true,
  });
  expect(
    mapTaskDetail({ ...parsed, story_point: null, due_date: null, is_completed: false }, previous),
  ).toMatchObject({ points: null, dueDate: null, isCompleted: false });
});

test('accepts live card detail nullability for sprint, points, checklist and description', () => {
  const live = {
    id: 37,
    board_id: 2,
    board_list_id: 9,
    card_number: 37,
    title: 'test',
    description: null,
    priority: 'low',
    assignees: [],
    labels: [{ id: 3, name: 'bug', color: null }],
    sprint_number: null,
    story_point: 0,
    position: 1,
    due_date: null,
    completed_at: null,
    is_completed: true,
    is_archived: false,
    checklist: {
      id: 12,
      title: 'Steps',
      created_at: testTime,
      items: [
        {
          id: 40,
          content: 'Member step',
          story_point: 0,
          is_completed: false,
          position: 0,
          completed_by_user: null,
          completed_at: null,
          created_at: testTime,
        },
      ],
    },
  };
  expect(taskDetailSchema.safeParse(live).success).toBe(true);
  expect(taskDetailSchema.safeParse({ ...live, checklist: undefined }).success).toBe(true);
  expect(taskDetailSchema.safeParse({ ...live, checklist: null }).success).toBe(true);
});

test('preserves legacy checklists and treats an explicit empty current collection as authoritative', async () => {
  const legacy = { id: 12, title: 'Legacy steps', created_at: testTime, items: [] };
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue({ ...detail, checklist: legacy });
  await expect(taskApi.detail(42, 10001)).resolves.toMatchObject({ checklists: [legacy] });
  request.mockResolvedValue({ ...detail, checklist: legacy, checklists: [] });
  await expect(taskApi.detail(42, 10001)).resolves.toMatchObject({
    checklists: [],
    checklist: null,
  });
  expect(taskSummarySchema.safeParse(testCard).success).toBe(true);
  expect(taskDetailSchema.safeParse(testCard).success).toBe(false);
});

test('accepts multiple embedded checklists and normalizes them through detail reads', async () => {
  const first = {
    id: 12,
    title: 'Steps',
    created_at: testTime,
    items: [] as Array<{
      id: number;
      content: string;
      story_point: null;
      is_completed: boolean;
      position: number;
    }>,
  };
  const second = { ...first, id: 13, title: 'QA' };
  const request = vi.spyOn(http, 'apiRequest');
  request.mockResolvedValue({ ...detail, checklists: [first, second] });
  await expect(taskApi.detail(42, 10001)).resolves.toMatchObject({
    checklists: [first, second],
    checklist: first,
  });
  request.mockResolvedValue([first, second]);
  await expect(taskApi.listChecklists(10001)).resolves.toEqual([first, second]);
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/checklists/',
    expect.objectContaining({ method: 'GET' }),
  );
  request.mockResolvedValue(first);
  await expect(taskApi.listChecklists(10001)).resolves.toEqual([first]);
  request.mockResolvedValue([first, { ...second, items: [{ id: 21, position: -1 }] }]);
  await expect(taskApi.listChecklists(10001)).rejects.toThrow('unexpected response');
  request.mockResolvedValue({ ...first, id: 99, title: 'New' });
  await expect(taskApi.createChecklist(10001, 'New')).resolves.toMatchObject({
    id: 99,
    title: 'New',
  });
  expect(request).toHaveBeenLastCalledWith(
    '/api/boards/cards/10001/checklists/',
    expect.objectContaining({ method: 'POST', body: { title: 'New' } }),
  );
});
