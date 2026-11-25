import type { TaskAttachment } from '../types/task-types';

export function createAttachmentFromFile(file: File): TaskAttachment {
  const url = URL.createObjectURL(file);
  return {
    id: crypto.randomUUID(),
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    url,
    isImage: file.type.startsWith('image/'),
    createdAt: new Date().toISOString(),
  };
}
