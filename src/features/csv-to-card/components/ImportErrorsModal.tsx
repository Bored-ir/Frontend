import { Button } from '../../../shared/ui/primitives/Button';
import { Modal } from '../../../shared/ui/overlays/Modal';
import type { ImportedRowError, ImportedSkippedRow } from '../api/csv-to-card-schemas';
import { localizedImportField, localizedRowError } from '../lib/copy';

export function ImportErrorsModal({
  errors,
  skipped,
  importedCount,
  invalidCount,
  skippedCount,
  onClose,
  locale,
}: {
  errors: ImportedRowError[];
  skipped: ImportedSkippedRow[];
  importedCount: number;
  invalidCount: number;
  skippedCount: number;
  onClose: () => void;
  locale: 'en' | 'fa';
}) {
  const hasErrors = errors.length > 0;
  const hasSkipped = skipped.length > 0;
  const number = new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en').format;
  return (
    <Modal
      open={invalidCount > 0 || skippedCount > 0 || hasErrors || hasSkipped}
      onClose={onClose}
      title={
        locale === 'fa'
          ? hasErrors && hasSkipped
            ? 'نتیجهٔ ورود فایل CSV'
            : hasSkipped
              ? 'کارت‌های تکراری رد شدند'
              : 'خطاهای ردیف‌های CSV'
          : hasErrors && hasSkipped
            ? 'CSV import results'
            : hasSkipped
              ? 'Duplicate cards skipped'
              : 'CSV row errors'
      }
      description={
        locale === 'fa'
          ? `واردشده: ${number(importedCount)} · نامعتبر: ${number(invalidCount)} · ردشده به‌دلیل تکراری بودن: ${number(skippedCount)}`
          : `Imported: ${number(importedCount)} · Invalid: ${number(invalidCount)} · Skipped as duplicates: ${number(skippedCount)}`
      }
      tone="info"
      footer={<Button onClick={onClose}>{locale === 'fa' ? 'بستن' : 'Close'}</Button>}
    >
      {hasErrors && (
        <section aria-label={locale === 'fa' ? 'ردیف‌های نامعتبر' : 'Invalid rows'}>
          <h3 className="mb-2 text-sm font-semibold">
            {locale === 'fa' ? 'ردیف‌های نامعتبر' : 'Invalid rows'}
          </h3>
          <ul className="space-y-2">
            {errors.map((error, index) => (
              <li
                key={`${error.line}-${error.field}-${index}`}
                className="rounded-control border border-border p-3 text-sm"
              >
                <strong>
                  {locale === 'fa' ? 'خط' : 'Line'} {number(error.line)}
                </strong>{' '}
                · <bdi>{localizedImportField(error.field, locale)}</bdi>
                <p className="mt-1 text-text-muted">{localizedRowError(error.message, locale)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {hasSkipped && (
        <section
          aria-label={locale === 'fa' ? 'کارت‌های تکراری ردشده' : 'Skipped duplicate cards'}
          className={hasErrors ? 'mt-4' : ''}
        >
          <h3 className="mb-2 text-sm font-semibold">
            {locale === 'fa' ? 'کارت‌های تکراری ردشده' : 'Skipped duplicate cards'}
          </h3>
          <ul className="space-y-2">
            {skipped.map((item, index) => (
              <li
                key={`${item.line}-${item.title}-${index}`}
                className="rounded-control border border-border p-3 text-sm"
              >
                <strong>
                  {locale === 'fa' ? 'خط' : 'Line'} {number(item.line)}
                </strong>{' '}
                · <bdi dir="auto">{item.title}</bdi>
                <p className="mt-1 text-text-muted">
                  {locale === 'fa'
                    ? 'کارت staging با همین عنوان، توضیحات و برچسب‌ها از قبل در این برد وجود دارد.'
                    : item.reason}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Modal>
  );
}
