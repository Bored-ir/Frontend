import type { SprintTask } from '../../tasks/public-api';
import type { BoardColumn } from '../types/board-types';

export function moveColumn(columns: BoardColumn[], id: string, index: number): BoardColumn[] {
  const ordered = [...columns].sort((a, b) => a.order - b.order);
  const column = ordered.find((item) => item.id === id);
  if (!column || !Number.isInteger(index)) return columns;
  const remaining = ordered.filter((item) => item.id !== id);
  remaining.splice(Math.max(0, Math.min(index, remaining.length)), 0, column);
  return remaining.map((item, position) => ({ ...item, order: (position + 1) * 100 }));
}

/** Explicit list membership and order are the only persisted local drag result. */
export function moveTask(
  tasks: SprintTask[],
  id: string,
  columnId: string,
  index: number,
): SprintTask[] {
  const task = tasks.find((item) => item.id === id);
  if (!task || !Number.isInteger(index)) return tasks;
  const destination = tasks
    .filter((item) => item.columnId === columnId && item.id !== id)
    .sort((a, b) => a.order - b.order);
  destination.splice(Math.max(0, Math.min(index, destination.length)), 0, { ...task, columnId });
  const source = tasks
    .filter((item) => item.columnId === task.columnId && item.id !== id)
    .sort((a, b) => a.order - b.order);
  const changes = new Map(
    [...(task.columnId === columnId ? [] : [source]), destination].flatMap((list) =>
      list.map((item, position) => [item.id, { ...item, order: (position + 1) * 100 }] as const),
    ),
  );
  return tasks.map((item) => changes.get(item.id) ?? item);
}
