import { useReducer } from 'react';
import { emptyCardFields, syncChecklistFields } from '../../tasks/lib/card-defaults';
import type { SprintTask, TaskInput, TaskLabel } from '../../tasks/public-api';
import { createSprintBoardFixture } from '../lib/sprint-board-fixture';
import { moveColumn, moveTask } from '../lib/board-order';
import type { BoardColumn, SprintBoardData } from '../types/board-types';

type BoardAction =
  | { type: 'add-column'; column: BoardColumn }
  | { type: 'delete-column'; id: string }
  | { type: 'rename-column'; id: string; name: string }
  | { type: 'reorder-column'; id: string; direction: -1 | 1 }
  | { type: 'move-column'; id: string; index: number }
  | { type: 'move-task'; id: string; columnId: string; index: number }
  | { type: 'add-task'; task: SprintTask }
  | { type: 'update-task'; id: string; changes: Partial<TaskInput> }
  | { type: 'comment'; id: string; body: string; commentId: string; createdAt: string }
  | { type: 'edit-comment'; taskId: string; commentId: string; body: string }
  | { type: 'delete-comment'; taskId: string; commentId: string }
  | { type: 'set-labels'; labels: TaskLabel[] };

function withActivity(
  task: SprintTask,
  actor: string,
  action: string,
): SprintTask {
  return {
    ...task,
    activity: [
      {
        id: crypto.randomUUID(),
        actor,
        action,
        createdAt: new Date().toISOString(),
      },
      ...task.activity,
    ],
  };
}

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
        tasks: tasks.map((task) => {
          if (task.id !== action.id) return task;
          const synced =
            action.changes.checklists || action.changes.checklist
              ? syncChecklistFields({
                  checklist: action.changes.checklist ?? task.checklist,
                  checklists: action.changes.checklists ?? task.checklists,
                })
              : null;
          const next: SprintTask = {
            ...task,
            ...action.changes,
            ...(synced ?? {}),
            activity: task.activity,
          };
          if (action.changes.columnId && action.changes.columnId !== task.columnId) {
            const from = state.columns.find((column) => column.id === task.columnId)?.name ?? 'list';
            const to =
              state.columns.find((column) => column.id === action.changes.columnId)?.name ?? 'list';
            return withActivity(next, 'Aria Chen', `moved this card from ${from} to ${to}`);
          }
          if (action.changes.memberIds) {
            return withActivity(next, 'Aria Chen', 'updated the members on this card');
          }
          if (action.changes.labelIds) {
            return withActivity(next, 'Aria Chen', 'updated the labels on this card');
          }
          return next;
        }),
      };
    }
    case 'comment':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.id
            ? withActivity(
                {
                  ...task,
                  comments: [
                    ...task.comments,
                    {
                      id: action.commentId,
                      author: 'Aria Chen',
                      authorId: '1',
                      body: action.body,
                      createdAt: action.createdAt,
                    },
                  ],
                },
                'Aria Chen',
                'added a comment',
              )
            : task,
        ),
      };
    case 'edit-comment':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.taskId
            ? {
                ...task,
                comments: task.comments.map((comment) =>
                  comment.id === action.commentId
                    ? {
                        ...comment,
                        body: action.body,
                        updatedAt: new Date().toISOString(),
                      }
                    : comment,
                ),
              }
            : task,
        ),
      };
    case 'delete-comment':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.taskId
            ? {
                ...task,
                comments: task.comments.filter((comment) => comment.id !== action.commentId),
              }
            : task,
        ),
      };
    case 'set-labels':
      return { ...state, labels: action.labels };
  }
}

/** One in-memory owner. Reload/unmount discards prototype mutations; no network or storage writes. */
export function useDemoSprintBoard() {
  const [data, dispatch] = useReducer(sprintBoardReducer, undefined, createSprintBoardFixture);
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
    const synced = syncChecklistFields(input);
    const task: SprintTask = {
      ...emptyCardFields(),
      ...input,
      ...synced,
      id: String(nextKey),
      backendId: nextKey,
      order:
        Math.max(
          0,
          ...data.tasks
            .filter((item) => item.columnId === input.columnId)
            .map((item) => item.order),
        ) + 100,
      comments: [],
      activity: [],
      memberIds: input.memberIds.length
        ? input.memberIds
        : input.assigneeId
          ? [input.assigneeId]
          : [],
    };
    dispatch({ type: 'add-task', task });
    return task;
  }
  return {
    data,
    deleteColumn: (id: string) => dispatch({ type: 'delete-column', id }),
    columns,
    addColumn,
    createTask,
    updateTask: (id: string, changes: Partial<TaskInput>) =>
      dispatch({ type: 'update-task', id, changes }),
    renameColumn: (id: string, name: string) => {
      if (name.trim()) dispatch({ type: 'rename-column', id, name: name.trim() });
    },
    reorderColumn: (id: string, direction: -1 | 1) =>
      dispatch({ type: 'reorder-column', id, direction }),
    moveColumn: (id: string, index: number) => dispatch({ type: 'move-column', id, index }),
    moveTask: (id: string, columnId: string, index: number) =>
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
    editComment: (taskId: string, commentId: string, body: string) => {
      if (body.trim()) dispatch({ type: 'edit-comment', taskId, commentId, body: body.trim() });
    },
    deleteComment: (taskId: string, commentId: string) =>
      dispatch({ type: 'delete-comment', taskId, commentId }),
    setLabels: (labels: TaskLabel[]) => dispatch({ type: 'set-labels', labels }),
  };
}
