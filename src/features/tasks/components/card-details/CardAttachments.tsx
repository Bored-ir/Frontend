import { useRef, useState, type DragEvent } from 'react';
import { Button } from '../../../../shared/ui/primitives/Button';
import { PaperclipIcon, TrashIcon, UploadIcon } from '../../../../shared/ui/primitives/icons';
import { createAttachmentFromFile } from '../../lib/create-attachment';
import type { TaskAttachment } from '../../types/task-types';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CardAttachments({
  attachments,
  coverAttachmentId,
  locale,
  readOnly,
  onChange,
  onCoverChange,
}: {
  attachments: TaskAttachment[];
  coverAttachmentId: string | null;
  locale: 'en' | 'fa';
  readOnly?: boolean;
  onChange: (attachments: TaskAttachment[]) => void;
  onCoverChange: (id: string | null) => void;
}) {
  const fa = locale === 'fa';
  const inputRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState('');

  function addFiles(files: FileList | File[]) {
    if (readOnly) return;
    const list = [...files];
    if (!list.length) return;
    setError('');
    setProgress(fa ? 'در حال بارگذاری…' : 'Uploading…');
    try {
      const next = list.map(createAttachmentFromFile);
      onChange([...attachments, ...next]);
      setProgress(null);
    } catch {
      setProgress(null);
      setError(fa ? 'بارگذاری ناموفق بود.' : 'Upload failed.');
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setActive(false);
    if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
  }

  function remove(id: string) {
    const target = attachments.find((item) => item.id === id);
    if (target?.url.startsWith('blob:')) URL.revokeObjectURL(target.url);
    onChange(attachments.filter((item) => item.id !== id));
    if (coverAttachmentId === id) onCoverChange(null);
  }

  return (
    <section className="card-details-section" aria-label={fa ? 'پیوست‌ها' : 'Attachments'}>
      <header>
        <h3>{fa ? 'پیوست‌ها' : 'Attachments'}</h3>
        {!readOnly && (
          <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <UploadIcon />
            {fa ? 'بارگذاری' : 'Upload'}
          </Button>
        )}
      </header>
      {!readOnly && (
        <div
          className="card-attachment-drop mb-3"
          data-active={active || undefined}
          onDragEnter={(event) => {
            event.preventDefault();
            setActive(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={() => setActive(false)}
          onDrop={onDrop}
        >
          <PaperclipIcon className="mx-auto mb-1 size-5" />
          <p className="m-0 text-sm">
            {fa ? 'پرونده را اینجا رها کنید یا بارگذاری را بزنید.' : 'Drop files here or use Upload.'}
          </p>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="sr-only"
            onChange={(event) => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>
      )}
      {progress ? (
        <p role="status" className="text-sm text-text-muted">
          {progress}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {attachments.length === 0 ? (
        <p className="text-sm text-text-muted">{fa ? 'پیوستی نیست.' : 'No attachments yet.'}</p>
      ) : (
        <div className="card-attachments-grid">
          {attachments.map((file) => (
            <article key={file.id} className="card-attachment-card">
              <div className="card-attachment-preview">
                {file.isImage ? (
                  <img src={file.url} alt={file.name} />
                ) : (
                  <PaperclipIcon className="size-6 text-text-muted" />
                )}
              </div>
              <div className="card-attachment-meta">
                <p className="m-0 truncate font-medium text-text" title={file.name}>
                  {file.name}
                </p>
                <p className="m-0 text-text-muted">{formatSize(file.size)}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <a href={file.url} download={file.name} className="text-primary underline">
                    {fa ? 'دانلود' : 'Download'}
                  </a>
                  {file.isImage && !readOnly && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-pressed={coverAttachmentId === file.id}
                      onClick={() =>
                        onCoverChange(coverAttachmentId === file.id ? null : file.id)
                      }
                    >
                      {coverAttachmentId === file.id
                        ? fa
                          ? 'حذف کاور'
                          : 'Remove cover'
                        : fa
                          ? 'کاور کارت'
                          : 'Set cover'}
                    </Button>
                  )}
                  {!readOnly && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={fa ? 'حذف پیوست' : 'Delete attachment'}
                      onClick={() => remove(file.id)}
                    >
                      <TrashIcon />
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
