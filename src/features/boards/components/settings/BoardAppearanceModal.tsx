import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ApiError } from '../../../../shared/api/http';
import { tr, type Language } from '../../../../shared/config/locale';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { CheckIcon, UploadIcon, XIcon } from '../../../../shared/ui/primitives/icons';
import {
  boardThemePresets,
  isBoardBackgroundFile,
  MAX_BOARD_IMAGE_BYTES,
  MAX_LOCAL_BOARD_IMAGE_BYTES,
  type BoardThemeValue,
} from '../../lib/board-theme';

function readImageDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
        return;
      }
      reject(new Error('Could not read the selected image.'));
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

export function BoardAppearanceModal({
  language,
  selected,
  onSelect,
  onUpload,
  onRemoveCustom,
  canManageBackground = true,
  onClose,
}: {
  language: Language;
  selected: BoardThemeValue;
  onSelect: (value: BoardThemeValue) => boolean | void | Promise<boolean | void>;
  /** When set, custom pictures are uploaded through the board background API. */
  onUpload?: (file: File) => Promise<void>;
  onRemoveCustom?: () => Promise<void>;
  canManageBackground?: boolean;
  onClose: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<BoardThemeValue>(() => ({
    preset: selected.preset,
    ...(selected.customImage ? { customImage: selected.customImage } : {}),
  }));
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [removeCustom, setRemoveCustom] = useState(false);
  const apiUpload = Boolean(onUpload);
  const maxBytes = apiUpload ? MAX_BOARD_IMAGE_BYTES : MAX_LOCAL_BOARD_IMAGE_BYTES;

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  function replacePreview(next?: string) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    if (next) previewUrlRef.current = next;
  }

  function handleSelectPreset(presetId: BoardThemeValue['preset']) {
    if (busy || !canManageBackground) return;
    replacePreview();
    setPendingFile(null);
    setDraft({ preset: presetId });
    setRemoveCustom(Boolean(selected.customImage));
    setError(undefined);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || busy || !canManageBackground) return;
    if (!isBoardBackgroundFile(file)) {
      setError(
        tr(
          language,
          'Please select a JPEG, PNG, GIF, or WEBP image.',
          'لطفاً یک تصویر JPEG، PNG، GIF یا WEBP انتخاب کنید.',
        ),
      );
      return;
    }
    if (file.size > maxBytes) {
      setError(
        tr(
          language,
          apiUpload
            ? 'Image is too large. Choose an image under 10 MB.'
            : 'Image is too large. Choose an image under 2 MB.',
          apiUpload
            ? 'حجم تصویر زیاد است. تصویری کمتر از ۱۰ مگابایت انتخاب کنید.'
            : 'حجم تصویر زیاد است. تصویری کمتر از ۲ مگابایت انتخاب کنید.',
        ),
      );
      return;
    }

    const url = URL.createObjectURL(file);
    replacePreview(url);
    setPendingFile(file);
    setRemoveCustom(false);
    setDraft({ preset: selected.preset, customImage: url });
    setError(undefined);
  }

  function handleRemoveCustom() {
    if (busy || !canManageBackground) return;
    replacePreview();
    setPendingFile(null);
    if (selected.customImage) {
      setDraft({ preset: 'default' });
      setRemoveCustom(true);
    } else {
      setDraft({ preset: selected.preset });
      setRemoveCustom(false);
    }
    setError(undefined);
  }

  async function handleDone() {
    if (busy) return;
    if (!canManageBackground) {
      onClose();
      return;
    }

    const unchanged =
      !pendingFile &&
      !removeCustom &&
      draft.preset === selected.preset &&
      (draft.customImage ?? '') === (selected.customImage ?? '');
    if (unchanged) {
      onClose();
      return;
    }

    setBusy(true);
    setError(undefined);
    try {
      if (pendingFile) {
        if (onUpload) {
          await onUpload(pendingFile);
        } else {
          const customImage = await readImageDataUrl(pendingFile);
          const saved = await onSelect({ preset: draft.preset, customImage });
          if (saved === false) {
            setError(
              tr(
                language,
                'Could not save this image in browser storage. Try a smaller image.',
                'ذخیره این تصویر در حافظه مرورگر ممکن نبود. تصویر کوچک‌تری امتحان کنید.',
              ),
            );
            return;
          }
        }
      } else {
        if (removeCustom && onRemoveCustom) {
          await onRemoveCustom();
        }
        const saved = await onSelect({ preset: draft.preset });
        if (saved === false) {
          setError(
            tr(
              language,
              'Could not update the board background.',
              'به‌روزرسانی پس‌زمینه برد ممکن نبود.',
            ),
          );
          return;
        }
      }
      onClose();
    } catch (caught) {
      setError(
        caught instanceof ApiError || caught instanceof Error
          ? caught.message
          : tr(
              language,
              'Could not update the board background.',
              'به‌روزرسانی پس‌زمینه برد ممکن نبود.',
            ),
      );
    } finally {
      setBusy(false);
    }
  }

  const hasCustom = Boolean(draft.customImage);
  const isDefault = draft.preset === 'default' && !hasCustom;
  const canEdit = canManageBackground && !busy;

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title={tr(language, 'Board appearance', 'ظاهر برد')}
      description={tr(
        language,
        'Choose a default background or upload a custom picture. The board updates when you click Done.',
        'یک پس‌زمینه پیش‌فرض انتخاب کنید یا تصویر دلخواه بارگذاری کنید. برد پس از «انجام شد» به‌روز می‌شود.',
      )}
      footer={
        <>
          {!isDefault && canEdit && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                handleSelectPreset('default');
              }}
            >
              {tr(language, 'Reset default', 'بازنشانی پیش‌فرض')}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => {
              void handleDone();
            }}
            disabled={busy}
          >
            {busy ? tr(language, 'Saving…', 'در حال ذخیره…') : tr(language, 'Done', 'انجام شد')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <InlineAlert tone="error" title={error} />}
        {!canManageBackground && (
          <InlineAlert
            tone="info"
            title={tr(
              language,
              'Only the board owner or an admin can change the background.',
              'فقط مالک برد یا ادمین می‌تواند پس‌زمینه را تغییر دهد.',
            )}
          />
        )}

        <div className="space-y-2">
          <p className="text-xs font-medium text-text-muted">
            {tr(language, 'Default backgrounds', 'پس‌زمینه‌های پیش‌فرض')}
          </p>
          <div
            className="grid grid-cols-2 gap-3 sm:grid-cols-3"
            role="radiogroup"
            aria-label={tr(language, 'Board background presets', 'پس‌زمینه‌های برد')}
          >
            {boardThemePresets.map((preset) => {
              const active = !hasCustom && preset.id === draft.preset;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!canEdit}
                  onClick={() => {
                    handleSelectPreset(preset.id);
                  }}
                  className={`group flex flex-col items-start gap-2 rounded-xl border p-2.5 text-start transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-line bg-surface hover:border-primary/50'
                  }`}
                >
                  <span
                    className="relative flex h-14 w-full items-center justify-center overflow-hidden rounded-lg border border-black/10"
                    style={preset.swatch ? { background: preset.swatch } : undefined}
                    aria-hidden="true"
                  >
                    {preset.image && (
                      <img
                        src={preset.image}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                    {active && (
                      <span className="absolute flex size-6 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
                        <CheckIcon className="size-3.5" />
                      </span>
                    )}
                  </span>
                  <span className="text-xs font-medium text-text">{preset.label[language]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-line pt-3">
          <p className="text-xs font-medium text-text-muted">
            {tr(language, 'Custom picture', 'تصویر دلخواه')}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="sr-only"
            aria-label={tr(language, 'Upload background picture', 'بارگذاری تصویر پس‌زمینه')}
            onChange={handleFileChange}
          />
          {hasCustom ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-primary bg-primary/5 p-2.5">
              <div className="flex items-center gap-3">
                <img
                  src={draft.customImage}
                  alt={tr(language, 'Selected board background', 'تصویر پس‌زمینه انتخاب‌شده')}
                  className="h-12 w-16 rounded-lg border border-line object-cover"
                />
                <span className="text-xs font-medium text-text">
                  {pendingFile
                    ? tr(language, 'Picture selected', 'تصویر انتخاب شد')
                    : tr(language, 'Custom picture active', 'تصویر دلخواه فعال است')}
                </span>
              </div>
              {canManageBackground && (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    leadingIcon={<UploadIcon className="size-4" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {tr(language, 'Change', 'تغییر')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    aria-label={tr(language, 'Remove custom picture', 'حذف تصویر دلخواه')}
                    onClick={handleRemoveCustom}
                  >
                    <XIcon className="size-4" />
                  </Button>
                </div>
              )}
            </div>
          ) : (
            canManageBackground && (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                leadingIcon={<UploadIcon className="size-4" />}
                onClick={() => fileInputRef.current?.click()}
              >
                {tr(language, 'Upload picture', 'بارگذاری تصویر')}
              </Button>
            )
          )}
        </div>
      </div>
    </Modal>
  );
}
