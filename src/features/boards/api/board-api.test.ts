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
  testMembers,
  testWorkspace,
  testCard,
  testKanban,
  testList,
  testTime,
  testStatus,
} from './board-test-fixtures';
import { mapBoard, mapList, withMemberAvatarColors } from './board-adapters';
import { formatTaskKey, formatTaskCardDate } from '../../tasks/public-api';
import { apiTaskPriorities } from '../../tasks/api';
import { boardApi } from './board-api';
import * as http from '../../../shared/api/http';
import { formatTaskDate, makeTaskDraft, validateTaskDraft } from '../../tasks/lib/task-form';
afterEach(() => vi.restoreAllMocks());
test('validates boards, nested Kanban and forward-compatible fields without coercion', () => {
  expect(boardSchema.parse(testBoard)).toEqual(testBoard);
  expect(kanbanSchema.parse(testKanban)).toEqual(testKanban);
  expect(boardSchema.parse({ ...testBoard, future: true })).not.toHaveProperty('future');
  expect(boardSchema.parse({ ...testBoard, background_image_url: null }).background_image_url).toBe(
    null,
  );
  expect(boardSchema.safeParse({ ...testBoard, id: '42' }).success).toBe(false);
  expect(() => parseResponse(boardSchema, { ...testBoard, name: 12 })).toThrow('name');
});
test('accepts current list responses without semantic list types and reads label filter options', async () => {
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
test.each(apiTaskPriorities)('accepts backend priority %s', (priority) =>
  expect(cardSchema.parse({ ...testCard, priority }).priority).toBe(priority),
);
test.each([
  { priority: 'urgent' },
  { id: 1.2 },
  { story_point: 1.5 },
  { story_point: -1 },
  { labels: 'Engineering' },
  { assignees: null },
  { is_completed: 'False' },
  { checklist_items_total: '2' },
  { done_label: '' },
  { priority: 'critical' },
  { due_date: '2026-11-12' },
  { due_date: 'not-a-date' },
  { due_date: undefined },
  { assignees: undefined },
])('rejects malformed fields %j', (change) =>
  expect(cardSchema.safeParse({ ...testCard, ...change }).success).toBe(false),
);
test('preserves nulls, offsets and integer identities through adapters; orders lists/cards', () => {
  const data = mapBoard(testBoard, {
    ...testKanban,
    lists: [
      { ...testList, id: 20, position: 9, name: 'Renamed done', cards: [] },
      ...testKanban.lists,
    ],
  });
  expect(data.columns.map((l) => l.backendId)).toEqual([6, 20]);
  expect(data.columns[1]?.completion).toBe('unfinished');
  expect(data.tasks[0]).toMatchObject({
    backendId: 10001,
    id: '10001',
    columnId: '6',
    dueDate: testTime,
    completedAt: null,
    category: '',
    points: 5,
    assigneeId: '10',
  });
  expect(data.people[0]).toMatchObject({ backendId: 10, name: 'Server assignee' });
  expect(formatTaskKey(42)).toBe('KB-42');
  expect(formatTaskKey(123456)).toBe('KB-123456');
  expect(mapList({ ...testList, name: 'Done' }).completion).toBe('unfinished');
  expect(formatTaskDate(testTime, 'en-US')).toContain('Nov 12');
  expect(formatTaskCardDate(testTime, 'en-US')).toBe('Nov 12');
  expect(formatTaskDate(testTime, 'fa-IR')).toBeTruthy();
});
test('attaches roster initials colors to card-assignee people without inventing values', () => {
  const data = mapBoard(testBoard, testKanban);
  const colored = withMemberAvatarColors(data, [
    { ...testMembers[0]!, member_id: 10, avatar_color: '#7DD3FC', avatar_text_color: '#000000' },
  ]);
  expect(colored.people.find((person) => person.backendId === 10)).toMatchObject({
    avatarColor: '#7DD3FC',
    avatarTextColor: '#000000',
  });

  const blank = withMemberAvatarColors(data, [
    { ...testMembers[0]!, member_id: 10, avatar_color: '', avatar_text_color: '' },
    { ...testMembers[1]!, member_id: 999 },
  ]);
  const assignee = blank.people.find((person) => person.backendId === 10);
  expect(assignee).not.toHaveProperty('avatarColor');
  expect(assignee).not.toHaveProperty('avatarTextColor');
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
    { ...testCard, id: 43, position: 0, assignees: [], due_date: null, story_point: null },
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

test('loads populated API cards with multiple assignees, labels and typed completion summaries', async () => {
  vi.spyOn(http, 'apiRequest').mockResolvedValue({
    ...testKanban,
    lists: [
      {
        ...testList,
        cards: [
          {
            ...testCard,
            is_completed: true,
            completed_at: testTime,
            done_label: { id: 2, name: 'Engineering' },
            task_duration_seconds: 3600,
            elapsed_seconds: 4000,
            time_remaining_seconds: -400,
            is_overdue: true,
          },
        ],
      },
    ],
  });
  const result = await boardApi.lists(42, {});
  const board = mapBoard(testBoard, result);
  expect(board.tasks[0]).toMatchObject({
    cardNumber: 101,
    assigneeIds: ['10', '11'],
    labels: [{ id: '2', name: 'Engineering' }],
    isCompleted: true,
    doneLabel: { id: 2, name: 'Engineering' },
    isOverdue: true,
    remainingSeconds: -400,
    checklistSummary: { total: 2, completed: 1, percentage: 50 },
  });
  expect(board.people.map((person) => person.backendId)).toEqual([10, 11]);
});

test('sends label and zero story points using the agreed filter parameters', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(testKanban);
  await boardApi.lists(42, { label: 'Engineering', story_point: 0 });
  expect(request).toHaveBeenCalledWith('/api/boards/42/lists/', {
    auth: 'protected',
    query: { label: 'Engineering', story_point: 0 },
  });
});

test('loads the full roster without renaming member identities to user identities', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(testMembers);
  const signal = new AbortController().signal;
  expect(await boardApi.members(42, signal)).toEqual(testMembers);
  expect(request).toHaveBeenLastCalledWith('/api/boards/42/members/', {
    auth: 'protected',
    signal,
  });
  request.mockResolvedValue([{ ...testMembers[0], member_id: '10' }]);
  await expect(boardApi.members(42)).rejects.toThrow('member_id');
});

test('passes the selected sprint to status only and validates the response sprint', async () => {
  const signal = new AbortController().signal;
  const request = vi
    .spyOn(http, 'apiRequest')
    .mockResolvedValue({ ...testStatus, sprint_number: 2 });
  await expect(boardApi.status(42, signal, 2)).resolves.toMatchObject({ sprint_number: 2 });
  expect(request).toHaveBeenCalledWith('/api/boards/42/status/', {
    auth: 'protected',
    signal,
    query: { sprint_number: 2 },
  });
  await expect(boardApi.status(42, signal, 3)).rejects.toThrow('different sprint');
  request.mockResolvedValue(testKanban);
  await boardApi.lists(42, { search: 'task' }, signal);
  expect(request).toHaveBeenLastCalledWith('/api/boards/42/lists/', {
    auth: 'protected',
    signal,
    query: { search: 'task' },
  });
});

test.each([
  '',
  '0912345678',
  '091234567890',
  '08123456789',
  '+989123456789',
  '09 123456789',
  '۰۹۱۲۳۴۵۶۷۸۹',
  '09123456789\n',
])('rejects an unsupported invitation phone %j before any request', async (phone) => {
  const request = vi.spyOn(http, 'apiRequest');
  await expect(boardApi.invite(42, phone)).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
});

test('sends only the validated phone and parses a pending invitation', async () => {
  const result = { invitation_id: 12, status: 'pending' };
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(result);
  await expect(boardApi.invite(42, '09123456789')).resolves.toEqual(result);
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/boards/42/invitations/', {
    auth: 'protected',
    method: 'POST',
    body: { phone_number: '09123456789' },
  });
});

test('lists board cards for archive and my-work filters', async () => {
  const archived = {
    id: 18,
    board_id: 42,
    card_number: 4,
    board_list_id: 7,
    title: 'Archived retries',
    is_archived: true,
  };
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue([archived]);
  await expect(boardApi.listCards(42)).resolves.toEqual([archived]);
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/boards/42/cards/', {
    auth: 'protected',
  });
});

test('patches board visibility through the visibility endpoint', async () => {
  const updated = { ...testBoard, is_public: true };
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(updated);
  await expect(boardApi.updateVisibility(42, true)).resolves.toEqual({ is_public: true });
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/boards/42/visibility/', {
    method: 'PATCH',
    auth: 'protected',
    body: { is_public: true },
  });
});

test('falls back to board update when visibility is unavailable', async () => {
  const request = vi
    .spyOn(http, 'apiRequest')
    .mockRejectedValueOnce(new http.ApiError('Not found', 404))
    .mockResolvedValueOnce({ is_public: false });
  await expect(boardApi.updateVisibility(42, false)).resolves.toEqual({ is_public: false });
  expect(request).toHaveBeenLastCalledWith('/api/boards/42/update/', {
    method: 'PATCH',
    auth: 'protected',
    body: { is_public: false },
  });
});

test('patches cover_image_id and accepts an omitted board body', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(undefined);
  await expect(boardApi.updateCoverImage(42, 3)).resolves.toBeNull();
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/boards/42/update/', {
    method: 'PATCH',
    auth: 'protected',
    body: { cover_image_id: 3 },
  });

  request.mockResolvedValue({ ...testBoard, cover_image_id: 3 });
  await expect(boardApi.updateCoverImage(42, 3)).resolves.toEqual({
    ...testBoard,
    cover_image_id: 3,
  });
});

test('uploads and deletes a board background image through the background endpoint', async () => {
  const uploaded = { ...testBoard, background_image_url: '/api/boards/42/background/' };
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(uploaded);
  const file = new File([new Uint8Array([1, 2, 3])], 'cover.png', { type: 'image/png' });
  await expect(boardApi.uploadBackground(42, file)).resolves.toEqual(uploaded);
  expect(request).toHaveBeenCalledWith(
    '/api/boards/42/background/',
    expect.objectContaining({
      method: 'PUT',
      auth: 'protected',
      timeoutMs: 120_000,
      body: expect.any(FormData),
    }),
  );
  const body = request.mock.calls[0]?.[1]?.body;
  expect(body).toBeInstanceOf(FormData);
  const imagePart = (body as FormData).get('image');
  expect(imagePart).toBeInstanceOf(File);
  expect((imagePart as File).name).toBe('cover.png');
  expect((imagePart as File).type).toBe('image/png');

  request.mockResolvedValue(undefined);
  await boardApi.deleteBackground(42);
  expect(request).toHaveBeenLastCalledWith('/api/boards/42/background/', {
    method: 'DELETE',
    auth: 'protected',
  });
});
