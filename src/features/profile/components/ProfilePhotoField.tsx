import { useId, useRef, type ChangeEvent } from 'react';

import { Avatar } from '../../../shared/ui/primitives/Avatar';
import { Button } from '../../../shared/ui/primitives/Button';

type ProfilePhotoFieldProps = {
  name: string;
  previewUrl?: string;
  error: string | null;
  onSelect: (file: File | null) => void;
};

export function ProfilePhotoField({ name, previewUrl, error, onSelect }: ProfilePhotoFieldProps) {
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
          <Button
            type="button"
            size="sm"
            variant="outline"
            surface="glass"
            onClick={() => inputRef.current?.click()}
          >
            Change Photo
          </Button>

          <p className="text-[11px] text-text-muted">JPG, PNG or GIF. Max 5 MB.</p>
        </div>
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/gif"
        className="sr-only"
        onChange={handleChange}
        aria-label="Choose profile photo"
      />

      {error && (
        <p className="text-xs text-danger-foreground" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
