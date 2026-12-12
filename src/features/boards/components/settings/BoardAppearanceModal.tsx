import { useRef, useState, type ChangeEvent } from 'react';
import { tr, type Language } from '../../../../shared/config/locale';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { CheckIcon, TrashIcon, UploadIcon } from '../../../../shared/ui/primitives/icons';
import {
  boardThemePresets,
  MAX_BOARD_IMAGE_BYTES,
  type BoardThemeValue,
} from '../../lib/board-theme';

export function BoardAppearanceModal({
  language,
  selected,
  onSelect,
  onClose,
}: {
  language: Language;
  selected: BoardThemeValue;
  onSelect: (value: BoardThemeValue) => boolean | void;
  onClose: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(
        tr(
          language,
          'Please select a valid image file.',
          'لطفاً یک فایل تصویری معتبر انتخاب کنید.',
        ),
      );
      return;
    }
    if (file.size > MAX_BOARD_IMAGE_BYTES) {
      setError(
        tr(
          language,
          'Image is too large. Choose an image under 2 MB.',
          'حجم تصویر زیاد است. تصویری کمتر از ۲ مگابایت انتخاب کنید.',
        ),
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !reader.result.startsWith('data:image/')) {
        setError(
          tr(language, 'Could not read the selected image.', 'خواندن تصویر انتخاب‌شده ممکن نبود.'),
        );
        return;
      }
      const saved = onSelect({ preset: selected.preset, customImage: reader.result });
      if (saved === false) {
        setError(
          tr(
            language,
            'Could not save this image in browser storage. Try a smaller image.',
            'ذخیره این تصویر در حافظه مرورگر ممکن نبود. تصویر کوچک‌تری امتحان کنید.',
          ),
        );
      } else {
        setError(undefined);
      }
    };
    reader.onerror = () => {
      setError(
        tr(language, 'Could not read the selected image.', 'خواندن تصویر انتخاب‌شده ممکن نبود.'),
      );
    };
    reader.readAsDataURL(file);
  }

  const hasCustom = Boolean(selected.customImage);
  const isDefault = selected.preset === 'default' && !hasCustom;

  return (
    <Modal
      open
      onClose={onClose}
      title={tr(language, 'Board appearance', 'ظاهر برد')}
      description={tr(
        language,
        'Choose a default background or upload a custom picture.',
        'یک پس‌زمینه پیش‌فرض انتخاب کنید یا تصویر دلخواه بارگذاری کنید.',
      )}
      footer={
        <>
          {!isDefault && (
            <Button
              variant="ghost"
              onClick={() => {
                setError(undefined);
                onSelect({ preset: 'default' });
              }}
            >
              {tr(language, 'Reset default', 'بازنشانی پیش‌فرض')}
            </Button>
          )}
          <Button variant="primary" onClick={onClose}>
            {tr(language, 'Done', 'انجام شد')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <InlineAlert tone="error" title={error} />}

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
              const active = !hasCustom && preset.id === selected.preset;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setError(undefined);
                    onSelect({ preset: preset.id });
                  }}
                  className={`group flex flex-col items-start gap-2 rounded-xl border p-2.5 text-start transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
            accept="image/*"
            className="sr-only"
            aria-label={tr(language, 'Upload background picture', 'بارگذاری تصویر پس‌زمینه')}
            onChange={handleFileChange}
          />
          {hasCustom ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-primary bg-primary/5 p-2.5">
              <div className="flex items-center gap-3">
                <img
                  src={selected.customImage}
                  alt={tr(language, 'Selected board background', 'تصویر پس‌زمینه انتخاب‌شده')}
                  className="h-12 w-16 rounded-lg border border-line object-cover"
                />
                <span className="text-xs font-medium text-text">
                  {tr(language, 'Custom picture active', 'تصویر دلخواه فعال است')}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  leadingIcon={<UploadIcon className="size-4" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {tr(language, 'Change', 'تغییر')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={tr(language, 'Remove custom picture', 'حذف تصویر دلخواه')}
                  onClick={() => {
                    setError(undefined);
                    onSelect({ preset: selected.preset });
                  }}
                >
                  <TrashIcon className="size-4" />
                </Button>
              </div>
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              leadingIcon={<UploadIcon className="size-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              {tr(language, 'Upload picture', 'بارگذاری تصویر')}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
