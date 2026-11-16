import { expect, test, vi, afterEach } from 'vitest';
import {
  boardSchema,
  kanbanSchema,
  cardSchema,
  parseResponse,
  createListSchema,
  updateListSchema,
} from './board-schemas';
import {
  testBoard,
  testWorkspace,
  testCard,
  testKanban,
  testList,
  testTime,
} from './board-test-fixtures';
import { mapBoard, mapList } from './board-adapters';
import { formatTaskKey, formatTaskCardDate } from '../../tasks/public-api';
import { taskPriorityValues } from '../../../shared/lib/task-priority';
import { boardApi } from './board-api';
import * as http from '../../../shared/api/http';
import { formatTaskDate, makeTaskDraft, validateTaskDraft } from '../../tasks/lib/task-form';
afterEach(() => vi.restoreAllMocks());
test('validates boards, nested Kanban and forward-compatible fields without coercion', () => {
  expect(boardSchema.parse(testBoard)).toEqual(testBoard);
  expect(kanbanSchema.parse(testKanban)).toEqual(testKanban);
  expect(boardSchema.parse({ ...testBoard, future: true })).not.toHaveProperty('future');
  expect(boardSchema.safeParse({ ...testBoard, id: '42' }).success).toBe(false);
  expect(() => parseResponse(boardSchema, { ...testBoard, name: 12 })).toThrow('name');
});
test('accepts observed boards without a background color and omits it from presentation', async () => {
  const response: Record<string, unknown> = { ...testBoard, icon_id: 1 };
  delete response.background_color;
  vi.spyOn(http, 'apiRequest').mockResolvedValue([response]);
  const boards = await boardApi.list();
  expect(boards[0]?.id).toBe(testBoard.id);
  const board = boardSchema.parse(response);
  expect(mapBoard(board, testKanban)).not.toHaveProperty('backgroundColor');
  expect(boardSchema.safeParse({ ...response, background_color: 123 }).success).toBe(false);
});
test('accepts current list responses without semantic list types or category filter options', async () => {
  const list: Record<string, unknown> = { ...testList };
  delete list.list_type;
  delete list.list_type_display;
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(list);
  const created = await boardApi.createList(42, { name: 'New' });
  expect(mapList(created)).toMatchObject({ listType: 'custom', completion: 'unfinished' });
  expect(createListSchema.safeParse({ name: 'New', list_type: 'custom' }).success).toBe(false);

  request.mockResolvedValue({
    board_id: 42,
    board_name: 'API board',
    board_category: null,
    priorities: [],
    labels: [],
    story_points: [],
  });
  expect(await boardApi.filters(42)).not.toHaveProperty('categories');
});
test.each(taskPriorityValues)('accepts backend priority %s', (priority) =>
  expect(cardSchema.parse({ ...testCard, priority }).priority).toBe(priority),
);
test.each([
  { priority: 'urgent' },
  { id: 1.2 },
  { story_point: 1.5 },
  { story_point: -1 },
  { category: ['Engineering'] },
  { due_date: '2026-11-12' },
  { due_date: 'not-a-date' },
  { due_date: undefined },
  { assignee: undefined },
])('rejects malformed fields %j', (change) =>
  expect(cardSchema.safeParse({ ...testCard, ...change }).success).toBe(false),
);
test('preserves nulls, offsets and integer identities through adapters; orders lists/cards', () => {
  const data = mapBoard(testBoard, {
    ...testKanban,
    lists: [
      { ...testList, id: 20, position: 9, name: 'Renamed done', list_type: 'done', cards: [] },
      ...testKanban.lists,
    ],
  });
  expect(data.columns.map((l) => l.backendId)).toEqual([6, 20]);
  expect(data.columns[1]?.completion).toBe('complete');
  expect(data.tasks[0]).toMatchObject({
    backendId: 10001,
    id: '10001',
    columnId: '6',
    dueDate: testTime,
    completedAt: null,
    category: 'Engineering',
    points: 5,
    assigneeId: '10',
  });
  expect(data.people[0]).toMatchObject({ backendId: 10, name: 'Server assignee' });
  expect(formatTaskKey(42)).toBe('KB-42');
  expect(formatTaskKey(123456)).toBe('KB-123456');
  expect(mapList({ ...testList, name: 'Done', list_type: 'review' }).completion).toBe('unfinished');
  expect(formatTaskDate(testTime, 'en-US')).toContain('Nov 12');
  expect(formatTaskCardDate(testTime, 'en-US')).toBe('Nov 12');
  expect(formatTaskDate(testTime, 'fa-IR')).toBeTruthy();
});
test('writes exact request DTOs, checks unsupported fields and handles 204 deletes', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(testKanban.lists[0]);
  await boardApi.createList(42, { name: 'New' });
  expect(request).toHaveBeenCalledWith('/api/boards/42/lists/', {
    method: 'POST',
    auth: 'protected',
    body: { name: 'New' },
  });
  await boardApi.updateList(42, 6, { position: 0 });
  expect(request).toHaveBeenLastCalledWith('/api/boards/42/lists/6/', {
    method: 'PATCH',
    auth: 'protected',
    body: { position: 0 },
  });
  request.mockResolvedValueOnce(undefined);
  await expect(boardApi.deleteList(42, 6)).resolves.toBeUndefined();
});
test('task forms reject fractional/localized fractional points and invalid date-times', () => {
  const base = { ...makeTaskDraft('6'), title: 'Draft' };
  for (const points of ['1.5', '۱.۵', '-1'])
    expect(
      validateTaskDraft({ ...base, points }, [{ id: '6', name: 'List' }], 'en', false).points,
    ).toBeTruthy();
  expect(
    validateTaskDraft({ ...base, dueDate: '2026-11-12' }, [{ id: '6', name: 'List' }], 'fa', false)
      .dueDate,
  ).toBeTruthy();
});

test('maps card order and nullable values without invented identities, estimates or dates', () => {
  const cards = [
    { ...testCard, id: 44, position: 8 },
    { ...testCard, id: 43, position: 0, assignee: null, due_date: null, story_point: null },
  ];
  const data = mapBoard(testBoard, { ...testKanban, lists: [{ ...testList, cards }] });
  expect(data.tasks.map((card) => card.backendId)).toEqual([43, 44]);
  expect(data.tasks[0]).toMatchObject({ assigneeId: '', dueDate: null, points: null });
  expect(createListSchema.safeParse({ name: 'List', cards: [] }).success).toBe(false);
  expect(updateListSchema.safeParse({ color: '#FFFFFF' }).success).toBe(false);
});

test('loads a validated workspace name and rejects cross-resource responses', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(testWorkspace);
  expect(await boardApi.workspace(7)).toMatchObject({ id: 7, name: 'Server workspace' });
  request.mockResolvedValue({ ...testBoard, id: 99 });
  await expect(boardApi.detail(42)).rejects.toThrow('identity');
});
