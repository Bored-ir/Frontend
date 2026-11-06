import { expect, test } from 'vitest';
import { createSprintBoardFixture } from './sprint-board-fixture';
import { moveColumn, moveTask } from './board-order';

const ids = (tasks: ReturnType<typeof createSprintBoardFixture>['tasks'], columnId: string) =>
  tasks
    .filter((task) => task.columnId === columnId)
    .sort((a, b) => a.order - b.order)
    .map((task) => task.id);

test('moves columns by stable identity and preserves completion metadata', () => {
  const data = createSprintBoardFixture();
  const reordered = moveColumn(data.columns, 'done', 0);
  expect(reordered.map((column) => column.id)).toEqual(['done', 'todo', 'doing', 'review']);
  expect(reordered.map((column) => column.order)).toEqual([100, 200, 300, 400]);
  expect(reordered[0]?.completion).toBe('complete');
  expect(data.columns[0]?.id).toBe('todo');
});

test('reorders tasks without losing cards, comments, selection IDs or unrelated lists', () => {
  const data = createSprintBoardFixture();
  const reordered = moveTask(data.tasks, 'kb-104', 'todo', 2);
  expect(ids(reordered, 'todo')).toEqual(['kb-112', 'kb-118', 'kb-104']);
  expect(reordered).toHaveLength(data.tasks.length);
  expect(reordered.find((task) => task.id === 'kb-101')).toBe(
    data.tasks.find((task) => task.id === 'kb-101'),
  );
  expect(ids(data.tasks, 'todo')).toEqual(['kb-104', 'kb-112', 'kb-118']);
});

test('moves between lists and into empty lists with explicit unique order values', () => {
  const data = createSprintBoardFixture();
  const moved = moveTask(data.tasks, 'kb-101', 'todo', 1);
  expect(ids(moved, 'todo')).toEqual(['kb-104', 'kb-101', 'kb-112', 'kb-118']);
  expect(ids(moved, 'doing')).toEqual(['kb-105', 'kb-108', 'kb-111']);
  expect(moved.find((task) => task.id === 'kb-101')?.comments).toEqual(
    data.tasks.find((task) => task.id === 'kb-101')?.comments,
  );
  const empty = moveTask(moved, 'kb-101', 'custom', 0);
  expect(empty.find((task) => task.id === 'kb-101')).toMatchObject({
    columnId: 'custom',
    order: 100,
  });
  expect(new Set(empty.map((task) => task.id)).size).toBe(data.tasks.length);
});

test('ignores missing entities and invalid positions', () => {
  const data = createSprintBoardFixture();
  expect(moveTask(data.tasks, 'missing', 'todo', 0)).toBe(data.tasks);
  expect(moveTask(data.tasks, 'kb-101', 'todo', NaN)).toBe(data.tasks);
  expect(moveColumn(data.columns, 'missing', 0)).toBe(data.columns);
});
