import { Button } from '../../../shared/ui/primitives/Button';
import { Modal } from '../../../shared/ui/overlays/Modal';
import type { ImportedRowError } from '../api/csv-to-card-schemas';

export function ImportErrorsModal({
  errors,
  onClose,
  locale,
}: {
  errors: ImportedRowError[];
  onClose: () => void;
  locale: 'en' | 'fa';
}) {
  return (
    <Modal
      open={errors.length > 0}
      onClose={onClose}
      title={locale === 'fa' ? 'خطاهای فایل CSV' : 'CSV row errors'}
      description={
        locale === 'fa'
          ? 'ردیف‌های معتبر وارد شدند؛ این ردیف‌ها نادیده گرفته شدند.'
          : 'Valid rows were imported. These rows were skipped.'
      }
      tone="info"
      footer={<Button onClick={onClose}>{locale === 'fa' ? 'بستن' : 'Close'}</Button>}
    >
      <ul className="space-y-2">
        {errors.map((error, index) => (
          <li
            key={`${error.line}-${error.field}-${index}`}
            className="rounded-control border border-border p-3 text-sm"
          >
            <strong>
              {locale === 'fa' ? 'خط' : 'Line'} {error.line}
            </strong>{' '}
            · <bdi>{error.field}</bdi>
            <p className="mt-1 text-text-muted">{error.message}</p>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
