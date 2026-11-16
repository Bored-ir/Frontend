export function formatTaskKey(id: number): string {
  if (!Number.isSafeInteger(id)) throw new Error('Task IDs must be safe integers.');
  return `KB-${id}`;
}
