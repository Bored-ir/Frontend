import type { ChecklistItem } from '../../../shared/ui/compositions/Checklist';
import type {
  TaskActivityEvent,
  TaskAttachment,
  TaskChecklistGroup,
  TaskInput,
} from '../types/task-types';

export function emptyCardFields(): Pick<
  TaskInput,
  | 'memberIds'
  | 'labelIds'
  | 'startDate'
  | 'checklists'
  | 'attachments'
  | 'coverAttachmentId'
  | 'completed'
> {
  return {
    memberIds: [],
    labelIds: [],
    startDate: null,
    checklists: [],
    attachments: [],
    coverAttachmentId: null,
    completed: false,
  };
}

export function syncChecklistFields(input: {
  checklist?: ChecklistItem[];
  checklists?: TaskChecklistGroup[];
}): { checklist: ChecklistItem[]; checklists: TaskChecklistGroup[] } {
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

export function emptyActivity(): TaskActivityEvent[] {
  return [];
}

export function emptyAttachments(): TaskAttachment[] {
  return [];
}

export function withCardDefaults<T extends Partial<TaskInput>>(
  input: T,
): T & ReturnType<typeof emptyCardFields> {
  const synced = syncChecklistFields({
    ...(input.checklist ? { checklist: input.checklist } : {}),
    ...(input.checklists ? { checklists: input.checklists } : {}),
  });
  return {
    ...emptyCardFields(),
    ...input,
    ...synced,
    memberIds:
      input.memberIds ??
      (input.assigneeId ? [input.assigneeId] : emptyCardFields().memberIds),
  };
}
