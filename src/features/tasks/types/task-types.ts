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
  body: string;
  createdAt: string;
  authorId?: string;
};
export type TaskLabel = { id: string; name: string };

export type TaskInput = {
  title: string;
  columnId: string;
  priority: TaskPriority;
  assigneeId: string;
  assigneeIds?: string[];
  labelIds?: string[];
  dueDate: string | null;
  category: string;
  points: number | null;
  description: string;
  checklist: ChecklistItem[];
};

export type SprintTask = TaskInput & {
  id: string;
  backendId: number;
  cardNumber?: number;
  labels?: TaskLabel[];
  checklistId?: number | undefined;
  checklistTitle?: string | undefined;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string | null;
  sprintNumber?: number | null;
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

export type TaskChecklistAction =
  | { type: 'create'; title: string }
  | { type: 'rename'; id: number; title: string }
  | { type: 'remove'; id: number }
  | { type: 'add-item'; id: number; content: string }
  | { type: 'update-item'; id: number; content?: string; is_completed?: boolean }
  | { type: 'remove-item'; id: number };

/** Read-only roster until the API documents membership-to-user identity mapping. */
export type TaskAssignmentRoster = {
  members: Array<{ memberId: number; name: string; role: string }>;
  status: 'loading' | 'error' | 'unmapped';
  onRetry: () => void;
};
