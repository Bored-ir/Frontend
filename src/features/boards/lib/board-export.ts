import type { SprintTask } from '../../tasks/public-api';
import type { BoardColumn, SprintBoardData } from '../types/board-types';

export type BoardExportScope = { type: 'all' } | { type: 'range'; from: number; to: number };

export type BoardExportPayload = {
  exportedAt: string;
  scope: BoardExportScope;
  board: {
    id: number;
    workspaceId: number;
    workspace: string;
    name: string;
    description: string;
    category?: string;
    currentSprintNumber?: number;
    sprintDurationDays?: number;
    isArchived: boolean;
  };
  columns: Array<{
    id: string;
    backendId: number;
    name: string;
    order: number;
    completion: BoardColumn['completion'];
  }>;
  tasks: Array<{
    id: string;
    backendId: number;
    cardNumber?: number;
    columnId: string;
    title: string;
    description: string;
    priority: SprintTask['priority'];
    sprintNumber: number | null;
    points: number | null;
    dueDate: string | null;
    isCompleted: boolean;
    order: number;
    assigneeIds: string[];
    labels: Array<{ id: string; name: string }>;
    checklistCount: number;
    commentCount: number;
  }>;
};

export function filterTasksForExport(tasks: SprintTask[], scope: BoardExportScope): SprintTask[] {
  if (scope.type === 'all') return tasks;
  return tasks.filter(
    (task) =>
      typeof task.sprintNumber === 'number' &&
      task.sprintNumber >= scope.from &&
      task.sprintNumber <= scope.to,
  );
}

export function buildBoardExportJson(
  data: SprintBoardData,
  columns: BoardColumn[],
  scope: BoardExportScope,
  exportedAt = new Date().toISOString(),
): BoardExportPayload {
  const filteredTasks = filterTasksForExport(data.tasks, scope);
  return {
    exportedAt,
    scope,
    board: {
      id: data.boardId,
      workspaceId: data.workspaceId,
      workspace: data.workspace,
      name: data.name ?? data.workspace,
      description: data.description ?? '',
      ...(data.category ? { category: data.category } : {}),
      ...(data.sprintNumber !== undefined ? { currentSprintNumber: data.sprintNumber } : {}),
      ...(data.sprintDurationDays !== undefined
        ? { sprintDurationDays: data.sprintDurationDays }
        : {}),
      isArchived: Boolean(data.isArchived),
    },
    columns: columns.map((column) => ({
      id: column.id,
      backendId: column.backendId,
      name: column.name,
      order: column.order,
      completion: column.completion,
    })),
    tasks: filteredTasks.map((task) => ({
      id: task.id,
      backendId: task.backendId,
      ...(task.cardNumber !== undefined ? { cardNumber: task.cardNumber } : {}),
      columnId: task.columnId,
      title: task.title,
      description: task.description,
      priority: task.priority,
      sprintNumber: task.sprintNumber ?? null,
      points: task.points,
      dueDate: task.dueDate,
      isCompleted: Boolean(task.isCompleted),
      order: task.order,
      assigneeIds: task.assigneeIds ?? (task.assigneeId ? [task.assigneeId] : []),
      labels: (task.labels ?? []).map(({ id, name }) => ({ id, name })),
      checklistCount: task.checklists?.length ?? (task.checklist.length > 0 ? 1 : 0),
      commentCount: task.comments.length,
    })),
  };
}

export function exportFilename(boardId: number, scope: BoardExportScope): string {
  if (scope.type === 'all') return `board-${boardId}-all.json`;
  return `board-${boardId}-sprints-${scope.from}-to-${scope.to}.json`;
}

export function downloadBoardJson(payload: BoardExportPayload, filename: string) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
