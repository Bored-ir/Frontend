import { useReducer } from 'react';
import type { SprintTask, TaskInput } from '../../tasks/public-api';
import { createSprintBoardFixture } from '../../boards/lib/sprint-board-fixture';
import { moveColumn, moveTask } from '../../boards/lib/board-order';
import type { BoardColumn, SprintBoardData } from '../../boards/types/board-types';

type BoardAction =
  | { type: 'add-column'; column: BoardColumn }
  | { type: 'delete-column'; id: string }
  | { type: 'rename-column'; id: string; name: string }
  | { type: 'reorder-column'; id: string; direction: -1 | 1 }
  | { type: 'move-column'; id: string; index: number }
  | { type: 'move-task'; id: string; columnId: string; index: number }
  | { type: 'add-task'; task: SprintTask }
  | {
      type: 'update-task';
      id: string;
      changes: Partial<TaskInput & Pick<SprintTask, 'isCompleted' | 'isArchived' | 'checklists'>>;
    }
  | { type: 'comment'; id: string; body: string; commentId: string; createdAt: string };

export function sprintBoardReducer(state: SprintBoardData, action: BoardAction): SprintBoardData {
  switch (action.type) {
    case 'delete-column':
      return {
        ...state,
        columns: state.columns.filter((c) => c.id !== action.id),
        tasks: state.tasks.filter((t) => t.columnId !== action.id),
      };
    case 'add-column':
      return { ...state, columns: [...state.columns, action.column] };
    case 'rename-column':
      return {
        ...state,
        columns: state.columns.map((column) =>
          column.id === action.id ? { ...column, name: action.name, persian: action.name } : column,
        ),
      };
    case 'reorder-column': {
      const columns = [...state.columns].sort((a, b) => a.order - b.order);
      const index = columns.findIndex((column) => column.id === action.id);
      const current = columns[index];
      const adjacent = columns[index + action.direction];
      if (!current || !adjacent) return state;
      return {
        ...state,
        columns: columns.map((column) =>
          column.id === current.id
            ? { ...column, order: adjacent.order }
            : column.id === adjacent.id
              ? { ...column, order: current.order }
              : column,
        ),
      };
    }
    case 'move-column':
      return { ...state, columns: moveColumn(state.columns, action.id, action.index) };
    case 'move-task':
      if (!state.columns.some((column) => column.id === action.columnId)) return state;
      return {
        ...state,
        tasks: moveTask(state.tasks, action.id, action.columnId, action.index),
      };
    case 'add-task':
      if (!state.columns.some((column) => column.id === action.task.columnId)) return state;
      return { ...state, tasks: [...state.tasks, action.task] };
    case 'update-task': {
      if (
        action.changes.columnId &&
        !state.columns.some((column) => column.id === action.changes.columnId)
      )
        return state;
      const current = state.tasks.find((task) => task.id === action.id);
      const destination = action.changes.columnId;
      const tasks =
        current && destination && destination !== current.columnId
          ? moveTask(
              state.tasks,
              action.id,
              destination,
              state.tasks.filter((task) => task.columnId === destination).length,
            )
          : state.tasks;
      return {
        ...state,
        tasks: tasks.map((task) => (task.id === action.id ? { ...task, ...action.changes } : task)),
      };
    }
    case 'comment':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.id
            ? {
                ...task,
                comments: [
                  ...task.comments,
                  {
                    id: action.commentId,
                    author: 'Aria Chen',
                    body: action.body,
                    createdAt: action.createdAt,
                  },
                ],
              }
            : task,
        ),
      };
  }
}

/** One in-memory owner. Reload/unmount discards prototype mutations; no network or storage writes. */
export function useLandingDemoSprintBoard(
  createInitialData: () => SprintBoardData = createSprintBoardFixture,
) {
  const [data, dispatch] = useReducer(sprintBoardReducer, undefined, createInitialData);
  const columns = [...data.columns].sort((a, b) => a.order - b.order);
  function addColumn(name: string) {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Enter a list name.');
    const id = String(Math.max(0, ...columns.map((c) => Number(c.id) || 0)) + 1);
    dispatch({
      type: 'add-column',
      column: {
        id,
        backendId: Number(id),
        listType: 'custom',
        name: trimmed,
        persian: trimmed,
        order: Math.max(0, ...columns.map((column) => column.order)) + 100,
        tone: 'purple',
        completion: 'unfinished',
      },
    });
    return id;
  }
  function createTask(input: TaskInput) {
    if (!columns.some((column) => column.id === input.columnId))
      throw new Error('Choose an available list.');
    const nextKey = Math.max(118, ...data.tasks.map((task) => task.backendId)) + 1;
    const task: SprintTask = {
      ...input,
      id: String(nextKey),
      backendId: nextKey,
      order:
        Math.max(
          0,
          ...data.tasks
            .filter((task) => task.columnId === input.columnId)
            .map((task) => task.order),
        ) + 100,
      comments: [],
    };
    dispatch({ type: 'add-task', task });
    return task;
  }
  return {
    data: {
      ...data,
      tasks: data.tasks.filter((task) => !task.isArchived),
    },
    archivedTasks: data.tasks.filter((task) => task.isArchived),
    deleteColumn: (id: string) => dispatch({ type: 'delete-column', id }),
    columns,
    addColumn,
    createTask,
    updateTask: (
      id: string,
      changes: Partial<TaskInput & Pick<SprintTask, 'isCompleted' | 'isArchived' | 'checklists'>>,
    ) => dispatch({ type: 'update-task', id, changes }),
    completeTask: async (id: string, isCompleted: boolean) =>
      dispatch({ type: 'update-task', id, changes: { isCompleted } }),
    archiveTask: async (id: string, archived = true) =>
      dispatch({ type: 'update-task', id, changes: { isArchived: archived } }),
    renameColumn: (id: string, name: string) => {
      if (name.trim()) dispatch({ type: 'rename-column', id, name: name.trim() });
    },
    reorderColumn: (id: string, direction: -1 | 1) =>
      dispatch({ type: 'reorder-column', id, direction }),
    moveColumn: (id: string, index: number) => dispatch({ type: 'move-column', id, index }),
    moveTask: (id: string, columnId: string, index = Number.MAX_SAFE_INTEGER) =>
      dispatch({ type: 'move-task', id, columnId, index }),
    addComment: (id: string, body: string) => {
      if (body.trim())
        dispatch({
          type: 'comment',
          id,
          body: body.trim(),
          commentId: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        });
    },
  };
}
