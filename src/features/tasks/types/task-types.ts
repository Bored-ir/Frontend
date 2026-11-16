import type { ChecklistItem } from '../../../shared/ui/compositions/Checklist';
import type { TaskPriority } from '../../../shared/lib/task-priority';

export type TaskPerson = {
  id: string;
  backendId: number;
  name: string;
  role?: string;
  src?: string;
};
export type TaskComment = { id: string; author: string; body: string; createdAt: string };

export type TaskInput = {
  title: string;
  columnId: string;
  priority: TaskPriority;
  assigneeId: string;
  dueDate: string | null;
  category: string;
  points: number | null;
  description: string;
  checklist: ChecklistItem[];
};

export type SprintTask = TaskInput & {
  id: string;
  backendId: number;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string | null;
  sprintNumber?: number | null;
  cardNumber?: number;
  assigneeIds?: string[];
  labels?: { id: number; name: string }[];
  doneLabel?: { id: number; name: string } | null;
  isOverdue?: boolean;
  durationSeconds?: number | null;
  elapsedSeconds?: number;
  remainingSeconds?: number | null;
  isCompleted?: boolean;
  checklistSummary?: { total: number; completed: number; percentage: number };
  order: number;
  comments: TaskComment[];
};

export type TaskColumnOption = { id: string; name: string };
