import { describe, expect, test } from 'vitest';
import type { BoardColumn, SprintBoardData } from '../types/board-types';
import { buildBoardExportJson, exportFilename, filterTasksForExport } from './board-export';

const columns: BoardColumn[] = [
  {
    id: 'col-1',
    backendId: 1,
    listType: 'todo',
    name: 'To Do',
    persian: 'برای انجام',
    order: 0,
    tone: 'neutral',
    completion: 'unfinished',
  },
];

const data: SprintBoardData = {
  workspaceId: 5,
  boardId: 42,
  workspace: 'Product',
  name: 'Core Platform',
  description: 'Main sprint board',
  sprintNumber: 3,
  sprintDurationDays: 14,
  isArchived: false,
  columns,
  people: [],
  tasks: [
    {
      id: '101',
      backendId: 101,
      columnId: 'col-1',
      title: 'Sprint 1 task',
      description: '',
      priority: 'medium',
      assigneeId: '',
      dueDate: null,
      category: '',
      points: 3,
      sprintNumber: 1,
      checklist: [],
      order: 0,
      comments: [],
    },
    {
      id: '102',
      backendId: 102,
      columnId: 'col-1',
      title: 'Sprint 2 task',
      description: '',
      priority: 'high',
      assigneeId: '',
      dueDate: null,
      category: '',
      points: 5,
      sprintNumber: 2,
      checklist: [],
      order: 1,
      comments: [],
    },
    {
      id: '103',
      backendId: 103,
      columnId: 'col-1',
      title: 'Sprint 4 task',
      description: '',
      priority: 'low',
      assigneeId: '',
      dueDate: null,
      category: '',
      points: 2,
      sprintNumber: 4,
      checklist: [],
      order: 2,
      comments: [],
    },
  ],
};

describe('board-export', () => {
  test('exports all tasks when scope is all', () => {
    const payload = buildBoardExportJson(data, columns, { type: 'all' }, '2026-12-11T00:00:00Z');
    expect(payload.board.id).toBe(42);
    expect(payload.tasks.map((task) => task.id)).toEqual(['101', '102', '103']);
    expect(exportFilename(42, { type: 'all' })).toBe('board-42-all.json');
  });

  test('filters tasks inclusively for sprint range n to m', () => {
    const filtered = filterTasksForExport(data.tasks, { type: 'range', from: 2, to: 4 });
    expect(filtered.map((task) => task.id)).toEqual(['102', '103']);
    expect(exportFilename(42, { type: 'range', from: 2, to: 4 })).toBe(
      'board-42-sprints-2-to-4.json',
    );
  });
});
