import { useRef, type ChangeEvent } from 'react';

import { Badge } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { PaperclipIcon, UploadIcon } from '../../../shared/ui/primitives/icons';
import { cn } from '../../../shared/lib/cn';

import type { UserProfile } from '../types/profile';
import { useProfileLanguage } from './profile-language';

type ResumeFieldProps = {
  resume: UserProfile['resume'];
  selectedFile: File | null;
  isRemoved?: boolean;
  error: string | null;
  restoreLabel?: string;
  onSelect: (file: File | null) => void;
  onRemove: () => void;
  onRestore?: () => void;
  className?: string;
  labels: {
    title: string;
    ready: string;
    uploaded: string;
    fileType: string;
    replace: string;
    remove: string;
    noFile: string;
    upload: string;
    chooseFile: string;
  };
};

const ACCEPT =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function formatFileSize(bytes: number, language: 'en' | 'fa') {
  const formatter = new Intl.NumberFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    maximumFractionDigits: 1,
  });
  if (bytes < 1024) return `${formatter.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${formatter.format(Math.round(bytes / 1024))} KB`;

  return `${formatter.format(Number((bytes / (1024 * 1024)).toFixed(1)))} MB`;
}

export function ResumeField({
  resume,
  selectedFile,
  isRemoved = false,
  error,
  restoreLabel = 'Restore',
  onSelect,
  onRemove,
  onRestore,
  className,
  labels,
}: ResumeFieldProps) {
  const language = useProfileLanguage();
  const inputRef = useRef<HTMLInputElement>(null);

  const fileName = isRemoved ? undefined : (selectedFile?.name ?? resume?.fileName);
  const fileSize = selectedFile?.size ?? resume?.sizeBytes;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onSelect(event.currentTarget.files?.[0] ?? null);
    event.currentTarget.value = '';
  }

  return (
    <div className={cn('flex min-h-0 flex-col gap-1.5', className)}>
      <label className="block text-sm font-semibold text-text">{labels.title}</label>

      <div className="flex min-h-0 flex-1 flex-col rounded-control border border-glass-border bg-glass-field/80 p-2.5">
        {fileName ? (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-primary">
                <PaperclipIcon className="size-4" />
              </span>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="break-all text-xs font-semibold text-text">{fileName}</span>

                  <Badge tone="primary" className="h-5 rounded px-2 text-[10px]">
                    {selectedFile ? labels.ready : labels.uploaded}
                  </Badge>
                </div>

                <p className="mt-0.5 text-[11px] text-text-muted">
                  {fileSize !== undefined ? `${formatFileSize(fileSize, language)} · ` : ''}
                  {labels.fileType}
                </p>
              </div>
            </div>

            <div className="mt-auto flex shrink-0 items-center gap-1 self-end">
              <Button
                type="button"
                variant="outline"
                surface="glass"
                size="sm"
                onClick={() => inputRef.current?.click()}
              >
                {labels.replace}
              </Button>

              {selectedFile || resume ? (
                <Button type="button" variant="ghost" surface="glass" size="sm" onClick={onRemove}>
                  {labels.remove}
                </Button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-between gap-2">
            <span className="text-xs text-text-muted">{labels.noFile}</span>

            <div className="flex items-center gap-1">
              {isRemoved && resume && onRestore ? (
                <Button type="button" variant="ghost" surface="glass" size="sm" onClick={onRestore}>
                  {restoreLabel}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                surface="glass"
                size="sm"
                leadingIcon={<UploadIcon className="size-3.5" />}
                onClick={() => inputRef.current?.click()}
              >
                {labels.upload}
              </Button>
            </div>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={handleChange}
        aria-label={labels.chooseFile}
      />

      {error && (
        <p className="text-xs text-danger-foreground" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
