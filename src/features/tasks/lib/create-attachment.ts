import type { CardAttachment } from './card-defaults';

export function createAttachmentFromFile(file: File): CardAttachment {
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
