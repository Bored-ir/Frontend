import { useState } from 'react';
import { tr, type Language } from '../../../../shared/config/locale';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { Button } from '../../../../shared/ui/primitives/Button';
import { FolderIcon } from '../../../../shared/ui/primitives/icons';

type ArchiveTab = 'cards' | 'lists';

export function BoardArchiveModal({
  language,
  onClose,
}: {
  language: Language;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<ArchiveTab>('cards');

  return (
    <Modal
      open
      onClose={onClose}
      title={tr(language, 'Archive Items', 'موارد بایگانی‌شده')}
      description={tr(
        language,
        'View archived cards and archived lists on this board.',
        'کارت‌ها و لیست‌های بایگانی‌شده این برد را ببینید.',
      )}
      footer={
        <Button variant="primary" onClick={onClose}>
          {tr(language, 'Close', 'بستن')}
        </Button>
      }
    >
      <div className="space-y-4">
        <div
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-surface p-1"
          role="tablist"
          aria-label={tr(language, 'Archive categories', 'دسته‌بندی موارد بایگانی‌شده')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cards'}
            onClick={() => setTab('cards')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-primary ${
              tab === 'cards'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-muted hover:text-text'
            }`}
          >
            {tr(language, 'Archived cards', 'کارت‌های بایگانی‌شده')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'lists'}
            onClick={() => setTab('lists')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-primary ${
              tab === 'lists'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-muted hover:text-text'
            }`}
          >
            {tr(language, 'Archived lists', 'لیست‌های بایگانی‌شده')}
          </button>
        </div>

        <div
          role="tabpanel"
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center"
        >
          <FolderIcon className="size-8 text-text-muted" />
          <p className="text-sm font-medium text-text">
            {tab === 'cards'
              ? tr(language, 'No archived cards', 'کارت بایگانی‌شده‌ای وجود ندارد')
              : tr(language, 'No archived lists', 'لیست بایگانی‌شده‌ای وجود ندارد')}
          </p>
          <p className="text-xs text-text-muted">
            {tab === 'cards'
              ? tr(
                  language,
                  'Cards archived on this board will appear here.',
                  'کارت‌هایی که در این برد بایگانی شوند در اینجا نمایش داده می‌شوند.',
                )
              : tr(
                  language,
                  'Lists archived on this board will appear here.',
                  'لیست‌هایی که در این برد بایگانی شوند در اینجا نمایش داده می‌شوند.',
                )}
          </p>
        </div>
      </div>
    </Modal>
  );
}
