import { useState } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { Modal } from '../../../shared/ui/overlays/Modal';
import type { KanbanDto } from '../../boards/api/board-schemas';

export function TransferImportedCardsModal({
  open,
  onClose,
  lists,
  selected,
  busy,
  error,
  locale,
  onTransfer,
}: {
  open: boolean;
  onClose: () => void;
  lists: KanbanDto | undefined;
  selected: number[];
  busy: boolean;
  error: string;
  locale: 'en' | 'fa';
  onTransfer: (listId: number) => void;
}) {
  const [chosenDestination, setChosenDestination] = useState('');
  const destination = lists?.lists.some((list) => String(list.id) === chosenDestination)
    ? chosenDestination
    : lists?.lists[0]
      ? String(lists.lists[0].id)
      : '';
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={locale === 'fa' ? 'انتقال کارت‌ها به فهرست' : 'Transfer cards to a list'}
      description={
        locale === 'fa' ? `${selected.length} کارت انتخاب شده` : `${selected.length} selected cards`
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {locale === 'fa' ? 'لغو' : 'Cancel'}
          </Button>
          <Button disabled={busy || !destination} onClick={() => onTransfer(Number(destination))}>
            {locale === 'fa' ? 'انتقال' : 'Transfer'}
          </Button>
        </>
      }
    >
      {lists ? (
        lists.lists.length ? (
          <SelectField
            label={locale === 'fa' ? 'فهرست مقصد' : 'Destination list'}
            value={destination}
            disabled={busy}
            options={lists.lists.map((list) => ({ value: String(list.id), label: list.name }))}
            onValueChange={setChosenDestination}
          />
        ) : (
          <p className="text-sm text-text-muted">
            {locale === 'fa'
              ? 'فهرست مقصدی در این برد وجود ندارد.'
              : 'This board has no destination lists.'}
          </p>
        )
      ) : (
        <p role="status">{locale === 'fa' ? 'در حال بارگذاری فهرست‌ها…' : 'Loading lists…'}</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger-foreground">
          {error}
        </p>
      )}
    </Modal>
  );
}
