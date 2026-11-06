import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useSprintBoard } from './useSprintBoard';

test('creates real ordered lists and tasks, preserving stable completion when lists change', () => {
  const { result } = renderHook(useSprintBoard);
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
      categories: [],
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
    result.current.renameColumn('done', 'Archived');
    result.current.reorderColumn('done', -1);
  });
  expect(result.current.columns.find((column) => column.id === 'done')).toMatchObject({
    name: 'Archived',
    completion: 'complete',
  });
  expect(result.current.columns.at(-1)?.id).toBe(id);
});

test('keeps task updates, checklist and comments on the selected entity', () => {
  const { result } = renderHook(useSprintBoard);
  const task = result.current.data.tasks.find((item) => item.id === 'kb-101');
  expect(task).toBeDefined();
  act(() => {
    result.current.updateTask('kb-101', { columnId: 'review' });
    result.current.addComment('kb-101', '  Ready for review.  ');
  });
  expect(result.current.data.tasks.find((item) => item.id === 'kb-101')).toMatchObject({
    columnId: 'review',
  });
  expect(
    result.current.data.tasks.find((item) => item.id === 'kb-101')?.comments.at(-1)?.body,
  ).toBe('Ready for review.');
  expect(
    result.current.data.tasks
      .filter((item) => item.id !== 'kb-101')
      .flatMap((item) => item.comments),
  ).toHaveLength(0);
  act(() => {
    result.current.updateTask('kb-101', { columnId: 'missing' });
  });
  expect(result.current.data.tasks.find((item) => item.id === 'kb-101')?.columnId).toBe('review');
  expect(() => result.current.addColumn('   ')).toThrow('Enter a list name.');
});
