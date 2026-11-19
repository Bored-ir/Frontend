import type { ChecklistItem } from '../../../shared/ui/compositions/Checklist';
import type { TaskPriority } from '../../../shared/lib/task-priority';

export type TaskPerson = {
  id: string;
  backendId: number;
  name: string;
  role?: string;
  src?: string;
};

export type TaskComment = {
  id: string;
  author: string;
  authorId?: string;
  body: string;
  createdAt: string;
  updatedAt?: string;
};

export type TaskLabelColor =
  | 'green'
  | 'yellow'
  | 'orange'
  | 'red'
  | 'purple'
  | 'blue'
  | 'sky'
  | 'lime'
  | 'pink'
  | 'black';

export type TaskLabel = {
  id: string;
  name: string;
  color: TaskLabelColor;
};

export type TaskChecklistGroup = {
  id: string;
  title: string;
  items: ChecklistItem[];
};

export type TaskAttachment = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  isImage: boolean;
  createdAt: string;
};

export type TaskActivityEvent = {
  id: string;
  actor: string;
  action: string;
  createdAt: string;
};

export type TaskInput = {
  title: string;
  columnId: string;
  priority: TaskPriority;
  assigneeId: string;
  memberIds: string[];
  labelIds: string[];
  startDate: string | null;
  dueDate: string | null;
  category: string;
  points: number | null;
  description: string;
  /** Flat checklist retained for create-form and card progress; synced from checklists. */
  checklist: ChecklistItem[];
  checklists: TaskChecklistGroup[];
  attachments: TaskAttachment[];
  coverAttachmentId: string | null;
  completed: boolean;
};

export type SprintTask = TaskInput & {
  id: string;
  backendId: number;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string | null;
  sprintNumber?: number | null;
  isCompleted?: string;
  checklistSummary?: { total: string; completed: string; percentage: string };
  order: number;
  comments: TaskComment[];
  activity: TaskActivityEvent[];
};

export type TaskColumnOption = { id: string; name: string };

export const TASK_LABEL_COLORS: readonly TaskLabelColor[] = [
  'green',
  'yellow',
  'orange',
  'red',
  'purple',
  'blue',
  'sky',
  'lime',
  'pink',
  'black',
] as const;
