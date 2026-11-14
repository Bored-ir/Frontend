import type { SprintTask } from '../../tasks/public-api';
import type { SprintBoardData } from '../types/board-types';

// Explicitly local prototype data. No API adapter or production fallback consumes this fixture.
const demoColumnIds: Record<string, string> = { todo: '1', doing: '2', review: '3', done: '4' };
const tasks: Array<[string, string, string, SprintTask['priority'], string, number]> = [
  ['KB-104', 'Design onboarding flow', 'todo', 'medium', 'Design', 3],
  ['KB-112', 'API rate limiting middleware', 'todo', 'high', 'Backend', 5],
  ['KB-118', 'Write integration tests', 'todo', 'low', 'QA', 3],
  ['KB-101', 'Implement real-time updates', 'doing', 'high', 'Frontend', 5],
  ['KB-105', 'Refactor authentication middleware', 'doing', 'critical', 'Security', 8],
  ['KB-108', 'Mobile responsive polish', 'doing', 'medium', 'Mobile', 3],
  ['KB-111', 'Add keyboard shortcuts', 'doing', 'low', 'Core', 2],
  ['KB-107', 'Permissions matrix', 'review', 'high', 'Security', 3],
  ['KB-110', 'Database query indexing', 'review', 'medium', 'Infra', 3],
  ['KB-98', 'Configure OAuth providers', 'done', 'medium', 'Auth', 2],
  ['KB-99', 'Set up CI pipeline', 'done', 'low', 'DevOps', 3],
  ['KB-100', 'Database migrations v2', 'done', 'low', 'DB', 5],
];

export function createSprintBoardFixture(): SprintBoardData {
  return {
    workspaceId: 1,
    boardId: 1,
    sprintNumber: 9,
    workspace: 'Acme Core Engine',
    columns: [
      {
        id: '1',
        backendId: 1,
        listType: 'todo',
        name: 'To Do',
        persian: 'برای انجام',
        order: 100,
        tone: 'neutral',
        completion: 'unfinished',
      },
      {
        id: '2',
        backendId: 2,
        listType: 'in_progress',
        name: 'In Progress',
        persian: 'در دست انجام',
        order: 200,
        tone: 'purple',
        completion: 'unfinished',
      },
      {
        id: '3',
        backendId: 3,
        listType: 'review',
        name: 'Review',
        persian: 'برای بررسی',
        order: 300,
        tone: 'amber',
        completion: 'unfinished',
      },
      {
        id: '4',
        backendId: 4,
        listType: 'done',
        name: 'Done',
        persian: 'تمام‌شده',
        order: 400,
        tone: 'peach',
        completion: 'complete',
      },
    ],
    people: [
      { id: '1', backendId: 1, name: 'Aria Chen', role: 'Staff Engineer' },
      { id: '2', backendId: 2, name: 'Sarah Kim', role: 'Product Designer' },
      { id: '3', backendId: 3, name: 'James Wilson', role: 'Backend Engineer' },
      { id: '4', backendId: 4, name: 'Lina Patel', role: 'Frontend Engineer' },
    ],
    tasks: tasks.map(([key, title, columnId, priority, category, points], index) => ({
      id: key.slice(3),
      backendId: Number(key.slice(3)),
      title,
      columnId: demoColumnIds[columnId] ?? columnId,
      priority,
      category,
      points,
      order: (index + 1) * 100,
      assigneeId: ['2', '3', '1', '1', '3', '4', '1', '3', '3', '1', '4', '3'][index] ?? '1',
      dueDate: columnId === 'done' ? '2024-10-21T12:00:00+03:30' : '2024-10-24T12:00:00+03:30',
      description:
        key === 'KB-101'
          ? 'Add live task synchronization so the board stays up to date across connected clients. Handle reconnects gracefully and preserve the current board and sprint context.'
          : `${title} for the current sprint. Review the implementation with the team, include the relevant tests, and document the result before moving this task to review.`,
      checklist:
        key === 'KB-101'
          ? [
              { id: 'socket', label: 'Set up WebSocket connection', completed: true },
              { id: 'reconnect', label: 'Handle reconnection logic', completed: true },
              { id: 'sync', label: 'Sync task updates', completed: true },
              { id: 'test', label: 'Add event handling tests', completed: false },
            ]
          : [],
      comments:
        key === 'KB-101'
          ? [
              {
                id: 'comment-reference',
                author: 'Aria Chen',
                createdAt: '2024-10-22T10:30:00+03:30',
                body: 'The connection and reconnect flow are ready for review. Next up: test updates across multiple clients.',
              },
            ]
          : [],
    })),
  };
}
