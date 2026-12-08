import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Button } from '../../../../shared/ui/primitives/Button';
import {
  FileTextIcon,
  PaperclipIcon,
  UploadIcon,
  XIcon,
} from '../../../../shared/ui/primitives/icons';
import {
  attachmentNeedsAuthFetch,
  extractDocxPreviewText,
  fetchAttachmentObjectUrl,
  isImageAttachment,
  isPdfAttachment,
  isWordAttachment,
  wordAttachmentKind,
} from '../../lib/attachment-preview';
import { createAttachmentFromFile } from '../../lib/create-attachment';
import type { CardAttachment as TaskAttachment } from '../../lib/card-defaults';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function AttachmentPreview({ file, locale }: { file: TaskAttachment; locale: 'en' | 'fa' }) {
  const showImage = isImageAttachment(file);
  const showPdf = !showImage && isPdfAttachment(file);
  const showWord = !showImage && !showPdf && isWordAttachment(file);
  if (!showImage && !showPdf && !showWord) {
    return <PaperclipIcon className="size-6 text-text-muted" aria-hidden="true" />;
  }
  return (
    <AttachmentMediaPreview
      key={file.url}
      file={file}
      locale={locale}
      showImage={showImage}
      showPdf={showPdf}
      showWord={showWord}
      wordKind={showWord ? wordAttachmentKind(file) : null}
    />
  );
}

function AttachmentMediaPreview({
  file,
  locale,
  showImage,
  showPdf,
  showWord,
  wordKind,
}: {
  file: TaskAttachment;
  locale: 'en' | 'fa';
  showImage: boolean;
  showPdf: boolean;
  showWord: boolean;
  wordKind: ReturnType<typeof wordAttachmentKind> | null;
}) {
  const fa = locale === 'fa';
  const [previewUrl, setPreviewUrl] = useState(() =>
    attachmentNeedsAuthFetch(file.url) ? null : file.url,
  );
  const [wordText, setWordText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | null = null;
    void (async () => {
      try {
        if (showWord) {
          if (wordKind === 'docx') {
            const text = await extractDocxPreviewText(file.url, controller.signal);
            if (!controller.signal.aborted) setWordText(text);
          }
          if (!controller.signal.aborted) setLoading(false);
          return;
        }
        if (!attachmentNeedsAuthFetch(file.url)) {
          if (!controller.signal.aborted) setPreviewUrl(file.url);
        } else {
          objectUrl = await fetchAttachmentObjectUrl(file.url, controller.signal);
          if (controller.signal.aborted) URL.revokeObjectURL(objectUrl);
          else setPreviewUrl(objectUrl);
        }
        if (!controller.signal.aborted) setLoading(false);
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
          setPreviewUrl(null);
          setLoading(false);
        }
      }
    })();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.url, showImage, showPdf, showWord, wordKind]);

  if (failed) {
    return (
      <div className="card-attachment-preview-fallback" aria-hidden="true">
        <PaperclipIcon className="size-6 text-text-muted" />
        <span className="truncate px-2 text-xs text-text-muted">{file.name}</span>
      </div>
    );
  }

  if (loading) {
    return (
      <span className="text-xs text-text-muted" role="status">
        {fa ? 'در حال بارگذاری پیش‌نمایش…' : 'Loading preview…'}
      </span>
    );
  }

  if (showImage && previewUrl) {
    return (
      <img
        src={previewUrl}
        alt={file.name}
        className="card-attachment-preview-media"
        onError={() => setFailed(true)}
      />
    );
  }

  if (showPdf && previewUrl) {
    return (
      <iframe
        title={fa ? `پیش‌نمایش ${file.name}` : `Preview ${file.name}`}
        src={`${previewUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0`}
        className="card-attachment-preview-media card-attachment-preview-pdf"
        tabIndex={-1}
      />
    );
  }

  if (showWord && wordKind) {
    return (
      <div className="card-attachment-doc-preview">
        <div className="card-attachment-doc-badge" data-kind={wordKind}>
          <FileTextIcon className="size-4" />
          <span>{wordKind.toUpperCase()}</span>
        </div>
        <p className="card-attachment-doc-name" title={file.name}>
          {file.name}
        </p>
        {wordText ? (
          <p className="card-attachment-doc-text">{wordText}</p>
        ) : (
          <p className="card-attachment-doc-text card-attachment-doc-text--muted">
            {fa ? 'پیش‌نمایش متن برای این پرونده در دسترس نیست.' : 'Text preview unavailable.'}
          </p>
        )}
      </div>
    );
  }

  return <PaperclipIcon className="size-6 text-text-muted" aria-hidden="true" />;
}

export function CardAttachments({
  attachments,
  locale,
  readOnly,
  onChange,
  onUploadFiles,
  onDeleteAttachment,
}: {
  attachments: TaskAttachment[];
  locale: 'en' | 'fa';
  readOnly?: boolean;
  onChange?: (attachments: TaskAttachment[]) => void;
  onUploadFiles?: (files: File[]) => void | Promise<void>;
  onDeleteAttachment?: (id: string) => void | Promise<void>;
}) {
  const fa = locale === 'fa';
  const inputRef = useRef<HTMLInputElement>(null);
  const download = useRef<AbortController | null>(null);
  useEffect(() => () => download.current?.abort(), []);
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function addFiles(files: FileList | File[]) {
    if (readOnly) return;
    const list = [...files];
    if (!list.length) return;
    setError('');
    setProgress(fa ? 'در حال بارگذاری…' : 'Uploading…');
    try {
      if (onUploadFiles) {
        await onUploadFiles(list);
      } else {
        const next = list.map(createAttachmentFromFile);
        onChange?.([...attachments, ...next]);
      }
      setProgress(null);
    } catch {
      setProgress(null);
      setError(fa ? 'بارگذاری ناموفق بود.' : 'Upload failed.');
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setActive(false);
    if (event.dataTransfer.files.length) void addFiles(event.dataTransfer.files);
  }

  async function remove(id: string) {
    if (readOnly) return;
    setError('');
    try {
      if (onDeleteAttachment) {
        await onDeleteAttachment(id);
        return;
      }
      const target = attachments.find((item) => item.id === id);
      if (target?.url.startsWith('blob:')) URL.revokeObjectURL(target.url);
      onChange?.(attachments.filter((item) => item.id !== id));
    } catch {
      setError(fa ? 'حذف پیوست ناموفق بود.' : 'Could not delete attachment.');
    }
  }

  async function downloadAttachment(file: TaskAttachment) {
    if (download.current) return;
    const controller = new AbortController();
    download.current = controller;
    setError('');
    try {
      const url = await fetchAttachmentObjectUrl(file.url, controller.signal);
      try {
        if (controller.signal.aborted) return;
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.click();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      if (!controller.signal.aborted) {
        setError(fa ? 'دانلود پیوست ناموفق بود.' : 'Could not download attachment.');
      }
    } finally {
      download.current = null;
    }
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
            {fa
              ? 'پرونده را اینجا رها کنید یا بارگذاری را بزنید.'
              : 'Drop files here or use Upload.'}
          </p>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="sr-only"
            onChange={(event) => {
              if (event.target.files) void addFiles(event.target.files);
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
                <AttachmentPreview file={file} locale={locale} />
              </div>
              <div className="card-attachment-meta">
                <p className="m-0 truncate font-medium text-text" title={file.name}>
                  {file.name}
                </p>
                <p className="m-0 text-text-muted">{formatSize(file.size)}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <a
                    href={file.url}
                    download={file.name}
                    className="text-primary underline"
                    onClick={(event) => {
                      if (!attachmentNeedsAuthFetch(file.url)) return;
                      event.preventDefault();
                      void downloadAttachment(file);
                    }}
                  >
                    {fa ? 'دانلود' : 'Download'}
                  </a>
                  {!readOnly && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={fa ? 'حذف پیوست' : 'Delete attachment'}
                      onClick={() => {
                        void remove(file.id);
                      }}
                    >
                      <XIcon />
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
