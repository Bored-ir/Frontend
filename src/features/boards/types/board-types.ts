import type { SprintTask, TaskLabel, TaskPerson, TaskInput } from '../../tasks/public-api';

export type BoardColumn = {
  id: string;
  backendId: number;
  listType: 'todo' | 'in_progress' | 'review' | 'done' | 'custom';
  name: string;
  persian: string;
  order: number;
  tone: 'neutral' | 'purple' | 'amber' | 'peach';
  completion: 'unfinished' | 'complete';
};
export type SprintBoardData = {
  workspaceId: number;
  boardId: number;
  workspace: string;
  name?: string;
  description?: string;
  category?: string;
  backgroundColor?: string;
  sprintNumber?: number;
  sprintDurationDays?: number;
  isArchived?: boolean;
  columns: BoardColumn[];
  tasks: SprintTask[];
  people: TaskPerson[];
  labels: TaskLabel[];
};
export type BoardLocale = 'en' | 'fa';

/** Shared presentation facade; server and demo implementations own their data independently. */
export type SprintBoardController = {
  data: SprintBoardData;
  columns: BoardColumn[];
  addColumn: (name: string) => string | Promise<string>;
  renameColumn: (id: string, name: string) => void | Promise<void>;
  deleteColumn: (id: string) => void | Promise<void>;
  moveColumn: (id: string, index: number) => void | Promise<void>;
  reorderColumn: (id: string, direction: -1 | 1) => void | Promise<void>;
  createTask: (input: TaskInput) => SprintTask | Promise<SprintTask>;
  updateTask: (id: string, changes: Partial<TaskInput>) => void | Promise<void>;
  moveTask: (id: string, columnId: string, index: number) => void | Promise<void>;
  addComment: (id: string, body: string) => void | Promise<void>;
  editComment?: (taskId: string, commentId: string, body: string) => void | Promise<void>;
  deleteComment?: (taskId: string, commentId: string) => void | Promise<void>;
  setLabels?: (labels: TaskLabel[]) => void | Promise<void>;
};
