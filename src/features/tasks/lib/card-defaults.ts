import type { ChecklistItem } from '../../../shared/ui/compositions/Checklist';
import type { SprintTask } from '../types/task-types';

export type TaskLabelColor =
  'green' | 'yellow' | 'orange' | 'red' | 'purple' | 'blue' | 'sky' | 'lime' | 'pink' | 'black';

export type CardLabel = { id: string; name: string; color?: TaskLabelColor };
export type CardChecklistGroup = { id: string; title: string; items: ChecklistItem[] };
export type CardAttachment = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  isImage: boolean;
  createdAt: string;
};
export type CardActivityEvent = {
  id: string;
  actor: string;
  action: string;
  createdAt: string;
};

/** View-model extras for CardDetailsShell; does not change board TaskInput. */
export type CardTaskView = SprintTask & {
  memberIds: string[];
  labelIds: string[];
  startDate: string | null;
  checklists: CardChecklistGroup[];
  attachments: CardAttachment[];
  coverAttachmentId: string | null;
  completed: boolean;
  activity: CardActivityEvent[];
  labels: CardLabel[];
};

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

export function syncChecklistFields(input: {
  checklist?: ChecklistItem[];
  checklists?: CardChecklistGroup[];
}): { checklist: ChecklistItem[]; checklists: CardChecklistGroup[] } {
  if (input.checklists && input.checklists.length > 0) {
    return {
      checklists: input.checklists,
      checklist: input.checklists.flatMap((group) => group.items),
    };
  }
  const checklist = input.checklist ?? [];
  if (checklist.length === 0) return { checklist: [], checklists: [] };
  return {
    checklist,
    checklists: [{ id: 'default-checklist', title: 'Checklist', items: checklist }],
  };
}

/** Normalize a sprint/API task into the Card Details view-model. */
export function asCardTask(task: SprintTask): CardTaskView {
  const memberIds = task.assigneeIds?.length
    ? [...task.assigneeIds]
    : task.assigneeId
      ? [task.assigneeId]
      : [];
  const synced = syncChecklistFields({
    checklist: task.checklist,
    ...(task.checklists?.length
      ? { checklists: task.checklists }
      : task.checklistId !== undefined
        ? {
            checklists: [
              {
                id: String(task.checklistId),
                title: task.checklistTitle ?? 'Checklist',
                items: task.checklist,
              },
            ],
          }
        : {}),
  });
  return {
    ...task,
    memberIds,
    assigneeIds: memberIds,
    assigneeId: memberIds[0] ?? '',
    labelIds: task.labelIds ?? task.labels?.map((label) => label.id) ?? [],
    labels: (task.labels ?? []).map((label) => ({
      id: label.id,
      name: label.name,
      color: (label.color as TaskLabelColor | undefined) ?? 'blue',
    })),
    startDate: null,
    ...synced,
    attachments: [],
    coverAttachmentId: null,
    completed: Boolean(task.isCompleted) || Boolean(task.completedAt),
    activity: [],
    comments: task.comments ?? [],
  };
}
