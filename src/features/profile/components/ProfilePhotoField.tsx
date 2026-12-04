import { useId, useRef, type ChangeEvent } from 'react';

import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Button } from '../../../shared/ui/primitives/Button';
import { TrashIcon } from '../../../shared/ui/primitives/icons';

type ProfilePhotoFieldProps = {
  name: string;
  previewUrl?: string;
  error: string | null;
  isLoading?: boolean;
  loadingLabel?: string;
  retryLabel?: string;
  removeLabel?: string;
  restoreLabel?: string;
  onRetry?: () => void;
  onRemove?: () => void;
  onRestore?: () => void;
  onSelect: (file: File | null) => void;
};

export function ProfilePhotoField({
  name,
  previewUrl,
  error,
  isLoading = false,
  loadingLabel,
  retryLabel,
  removeLabel,
  restoreLabel,
  onRetry,
  onRemove,
  onRestore,
  onSelect,
}: ProfilePhotoFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onSelect(event.currentTarget.files?.[0] ?? null);
    event.currentTarget.value = '';
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-text">Profile Photo</label>

      <div className="flex items-center gap-3">
        <Avatar {...(previewUrl !== undefined ? { src: previewUrl } : {})} name={name} size="lg" />

        <div className="flex min-w-0 flex-col items-start gap-1">
          <div className="flex flex-wrap items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              surface="glass"
              onClick={() => inputRef.current?.click()}
            >
              Change Photo
            </Button>
            {onRemove ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                surface="glass"
                leadingIcon={<TrashIcon className="size-3.5" />}
                onClick={onRemove}
              >
                {removeLabel}
              </Button>
            ) : null}
            {onRestore ? (
              <Button type="button" size="sm" variant="ghost" surface="glass" onClick={onRestore}>
                {restoreLabel}
              </Button>
            ) : null}
          </div>

          <p className="text-[11px] text-text-muted">JPG, PNG, GIF or WEBP. Max 5 MB.</p>
        </div>
      </div>

      {isLoading ? (
        <p className="text-xs text-text-muted" role="status">
          {loadingLabel}
        </p>
      ) : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="sr-only"
        onChange={handleChange}
        aria-label="Choose profile photo"
      />

      {error && (
        <div className="flex items-center gap-2">
          <p className="text-xs text-danger-foreground" role="alert">
            {error}
          </p>
          {onRetry ? (
            <Button type="button" size="sm" variant="ghost" surface="glass" onClick={onRetry}>
              {retryLabel}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
