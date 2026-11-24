import type { TaskChecklistAction } from '../../tasks/public-api';
import type { SprintTask, TaskPerson, TaskInput } from '../../tasks/public-api';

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
  createTask: (input: TaskInput) => SprintTask | Promise<void>;
  updateTask: (id: string, changes: Partial<TaskInput>) => void | Promise<void>;
  moveTask: (id: string, columnId: string, index?: number) => void | Promise<void>;
  addComment: (id: string, body: string) => void | Promise<void>;
  completeTask?: ((id: string, completed: boolean) => Promise<void>) | undefined;
  deleteTask?: (id: string) => Promise<void>;
  editChecklist?: (id: string, action: TaskChecklistAction) => Promise<void>;
  editComment?: (id: string, commentId: string, content: string) => Promise<void>;
  deleteComment?: (id: string, commentId: string) => Promise<void>;
};

export type BoardAccount = {
  name: string;
  description: string;
  loggingOut: boolean;
  onProfile: () => void;
  onLogout: () => void;
};
