import type { SprintTask } from '../types/task-types';

export function formatTaskKey(
  source: number | Pick<SprintTask, 'cardNumber' | 'backendId'>,
): string {
  // Demo tasks use their local sequence. API board and detail DTOs require card_number.
  const id = typeof source === 'number' ? source : (source.cardNumber ?? source.backendId);
  if (!Number.isSafeInteger(id)) throw new Error('Task IDs must be safe integers.');
  return `KB-${id}`;
}
