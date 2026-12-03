import { getApiBaseUrl } from '../../../shared/config/env';
import { getAccessToken } from '../../../shared/api/session';
import type { CardAttachment } from './card-defaults';

const WORD_MIME_TYPES = new Set([
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-word.document.macroenabled.12',
]);

export function isImageAttachment(file: Pick<CardAttachment, 'isImage' | 'mimeType' | 'name'>) {
  if (file.isImage || file.mimeType.startsWith('image/')) return true;
  return /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(file.name);
}

export function isPdfAttachment(file: Pick<CardAttachment, 'mimeType' | 'name'>) {
  return file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export function isWordAttachment(file: Pick<CardAttachment, 'mimeType' | 'name'>) {
  if (WORD_MIME_TYPES.has(file.mimeType.toLowerCase())) return true;
  return /\.docx?$/i.test(file.name);
}

export function wordAttachmentKind(
  file: Pick<CardAttachment, 'mimeType' | 'name'>,
): 'docx' | 'doc' {
  if (/\.docx$/i.test(file.name) || file.mimeType.toLowerCase().includes('openxmlformats')) {
    return 'docx';
  }
  return 'doc';
}

/** Prefer same-origin `/api/...` so the Vite proxy and bearer auth both apply. */
export function resolveAttachmentRequestUrl(url: string): string {
  if (url.startsWith('blob:') || url.startsWith('data:')) return url;
  if (url.startsWith('/api/')) return `${getApiBaseUrl()}${url}`;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.pathname.startsWith('/api/')) {
      return `${getApiBaseUrl()}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Keep the original URL when parsing fails.
  }
  return url;
}

export function attachmentNeedsAuthFetch(url: string): boolean {
  if (url.startsWith('blob:') || url.startsWith('data:')) return false;
  if (url.startsWith('/api/')) return true;
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.pathname.startsWith('/api/');
  } catch {
    return false;
  }
}

async function readAttachmentBlob(url: string, signal?: AbortSignal): Promise<Blob> {
  const init: RequestInit = {
    ...(signal ? { signal } : {}),
  };
  if (!attachmentNeedsAuthFetch(url)) {
    if (url.startsWith('blob:') || url.startsWith('data:')) {
      const response = await fetch(url, init);
      if (!response.ok) throw new Error(`Preview failed (${response.status}).`);
      return response.blob();
    }
    const response = await fetch(url, { ...init, credentials: 'include' });
    if (!response.ok) throw new Error(`Preview failed (${response.status}).`);
    return response.blob();
  }
  const token = getAccessToken();
  if (!token) throw new Error('Sign in to preview this attachment.');
  const response = await fetch(resolveAttachmentRequestUrl(url), {
    ...init,
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: '*/*',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error(`Preview failed (${response.status}).`);
  return response.blob();
}

/** Downloads an attachment for preview; caller must revoke the returned object URL. */
export async function fetchAttachmentObjectUrl(url: string, signal?: AbortSignal): Promise<string> {
  if (!attachmentNeedsAuthFetch(url)) return url;
  const blob = await readAttachmentBlob(url, signal);
  return URL.createObjectURL(blob);
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(offset, offset + length));
}

function readUint16(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! | (bytes[offset + 1]! << 8);
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset]! |
      (bytes[offset + 1]! << 8) |
      (bytes[offset + 2]! << 16) |
      (bytes[offset + 3]! << 24)) >>>
    0
  );
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Deflate is unavailable in this browser.');
  }
  const stream = new Blob([data.buffer as ArrayBuffer])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Reads one stored/deflated ZIP entry by exact path (used for DOCX document.xml). */
async function readZipEntry(bytes: Uint8Array, entryName: string): Promise<string | null> {
  let end = -1;
  for (let i = Math.max(0, bytes.length - 0xffff); i <= bytes.length - 22; i += 1) {
    if (readUint32(bytes, i) === 0x06054b50) end = i;
  }
  if (end < 0) return null;
  let offset = readUint32(bytes, end + 16);
  const entryCount = readUint16(bytes, end + 10);
  for (let index = 0; index < entryCount; index += 1) {
    if (offset + 46 > bytes.length || readUint32(bytes, offset) !== 0x02014b50) return null;
    const compression = readUint16(bytes, offset + 10);
    const compactSize = readUint32(bytes, offset + 20);
    const nameLength = readUint16(bytes, offset + 28);
    const extraLength = readUint16(bytes, offset + 30);
    const commentLength = readUint16(bytes, offset + 32);
    const localOffset = readUint32(bytes, offset + 42);
    const name = readAscii(bytes, offset + 46, nameLength);
    offset += 46 + nameLength + extraLength + commentLength;
    if (name !== entryName) continue;
    if (localOffset + 30 > bytes.length || readUint32(bytes, localOffset) !== 0x04034b50) {
      return null;
    }
    const localNameLength = readUint16(bytes, localOffset + 26);
    const localExtraLength = readUint16(bytes, localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compactSize;
    if (dataEnd > bytes.length) return null;
    const payload = bytes.subarray(dataStart, dataEnd);
    const inflated =
      compression === 0 ? payload : compression === 8 ? await inflateRaw(payload) : null;
    if (!inflated) return null;
    return new TextDecoder('utf-8').decode(inflated);
  }
  return null;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Best-effort plain-text snippet from a .docx attachment. Legacy .doc returns empty. */
export async function extractDocxPreviewText(
  url: string,
  signal?: AbortSignal,
  maxChars = 220,
): Promise<string> {
  const blob = await readAttachmentBlob(url, signal);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const xml = await readZipEntry(bytes, 'word/document.xml');
  if (!xml) return '';
  const text = decodeXmlEntities(
    xml
      .replace(/<w:tab\/>/gi, ' ')
      .replace(/<w:br\s*\/>/gi, '\n')
      .replace(/<\/w:p>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]{2,}/g, ' ')
      .trim(),
  );
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars).trimEnd()}…`;
}
