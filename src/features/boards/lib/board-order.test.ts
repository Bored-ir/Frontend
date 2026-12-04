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
  const reordered = moveColumn(data.columns, '4', 0);
  expect(reordered.map((column) => column.id)).toEqual(['4', '1', '2', '3']);
  expect(reordered.map((column) => column.order)).toEqual([100, 200, 300, 400]);
  expect(reordered[0]?.completion).toBe('complete');
  expect(data.columns[0]?.id).toBe('1');
});

test('reorders tasks without losing cards, comments, selection IDs or unrelated lists', () => {
  const data = createSprintBoardFixture();
  const reordered = moveTask(data.tasks, '104', '1', 2);
  expect(ids(reordered, '1')).toEqual(['112', '118', '104']);
  expect(reordered).toHaveLength(data.tasks.length);
  expect(reordered.find((task) => task.id === '101')).toBe(
    data.tasks.find((task) => task.id === '101'),
  );
  expect(ids(data.tasks, '1')).toEqual(['104', '112', '118']);
});

test('moves between lists and into empty lists with explicit unique order values', () => {
  const data = createSprintBoardFixture();
  const moved = moveTask(data.tasks, '101', '1', 1);
  expect(ids(moved, '1')).toEqual(['104', '101', '112', '118']);
  expect(ids(moved, '2')).toEqual(['105', '108', '111']);
  expect(moved.find((task) => task.id === '101')?.comments).toEqual(
    data.tasks.find((task) => task.id === '101')?.comments,
  );
  const empty = moveTask(moved, '101', 'custom', 0);
  expect(empty.find((task) => task.id === '101')).toMatchObject({
    columnId: 'custom',
    order: 100,
  });
  expect(new Set(empty.map((task) => task.id)).size).toBe(data.tasks.length);
});

test('ignores missing entities and invalid positions', () => {
  const data = createSprintBoardFixture();
  expect(moveTask(data.tasks, 'missing', '1', 0)).toBe(data.tasks);
  expect(moveTask(data.tasks, '101', '1', NaN)).toBe(data.tasks);
  expect(moveColumn(data.columns, 'missing', 0)).toBe(data.columns);
});
