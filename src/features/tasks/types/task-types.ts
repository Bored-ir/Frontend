import type { ChecklistItem } from '../../../shared/ui/compositions/Checklist';
import type { PriorityTone } from '../../../shared/ui/primitives/Badge';

export type TaskPerson = { id: string; name: string; role: string };
export type TaskComment = { id: string; author: string; body: string; createdAt: string };

export type TaskInput = {
  title: string;
  columnId: string;
  priority: PriorityTone;
  assigneeId: string;
  dueDate: string;
  categories: string[];
  points: number | null;
  description: string;
  checklist: ChecklistItem[];
};

export type SprintTask = TaskInput & {
  id: string;
  key: string;
  order: number;
  comments: TaskComment[];
};

export type TaskColumnOption = { id: string; name: string };
