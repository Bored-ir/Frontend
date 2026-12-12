import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useDemoSprintBoard } from './useDemoSprintBoard';

test('creates demo ordered lists and tasks, preserving stable completion when lists change', () => {
  const { result } = renderHook(useDemoSprintBoard);
  const original = result.current.columns.map((column) => ({ ...column }));
  let id = '';
  act(() => {
    id = result.current.addColumn('  Release preparation  ');
  });
  expect(result.current.columns.slice(0, original.length)).toEqual(original);
  expect(result.current.columns.at(-1)).toMatchObject({
    id,
    name: 'Release preparation',
    completion: 'unfinished',
  });
  act(() => {
    result.current.createTask({
      title: 'Prepare release notes',
      columnId: id,
      priority: 'medium',
      assigneeId: '',
      dueDate: '',
      category: '',
      points: 5,
      description: '',
      checklist: [],
    });
  });
  expect(result.current.data.tasks.at(-1)).toMatchObject({
    columnId: id,
    title: 'Prepare release notes',
    points: 5,
  });
  act(() => {
    result.current.renameColumn('4', 'Archived');
    result.current.reorderColumn('4', -1);
  });
  expect(result.current.columns.find((column) => column.id === '4')).toMatchObject({
    name: 'Archived',
    completion: 'complete',
  });
  expect(result.current.columns.at(-1)?.id).toBe(id);
});

test('keeps task updates, checklist and comments on the selected entity', () => {
  const { result } = renderHook(useDemoSprintBoard);
  const task = result.current.data.tasks.find((item) => item.id === '101');
  expect(task).toBeDefined();
  act(() => {
    result.current.updateTask('101', { columnId: '3' });
    result.current.addComment('101', '  Ready for review.  ');
  });
  expect(result.current.data.tasks.find((item) => item.id === '101')).toMatchObject({
    columnId: '3',
  });
  expect(result.current.data.tasks.find((item) => item.id === '101')?.comments.at(-1)?.body).toBe(
    'Ready for review.',
  );
  expect(
    result.current.data.tasks.filter((item) => item.id !== '101').flatMap((item) => item.comments),
  ).toHaveLength(0);
  act(() => {
    result.current.updateTask('101', { columnId: 'missing' });
  });
  expect(result.current.data.tasks.find((item) => item.id === '101')?.columnId).toBe('3');
  expect(() => result.current.addColumn('   ')).toThrow('Enter a list name.');
});

test('archives a card off the board and restores it from archived tasks', async () => {
  const { result } = renderHook(useDemoSprintBoard);
  const task = result.current.data.tasks.find((item) => item.id === '101');
  expect(task).toBeDefined();
  await act(async () => {
    await result.current.archiveTask?.('101', true);
  });
  expect(result.current.data.tasks.find((item) => item.id === '101')).toBeUndefined();
  expect(result.current.archivedTasks?.find((item) => item.id === '101')?.title).toBe(task?.title);
  await act(async () => {
    await result.current.archiveTask?.('101', false);
  });
  expect(result.current.data.tasks.find((item) => item.id === '101')?.title).toBe(task?.title);
});
