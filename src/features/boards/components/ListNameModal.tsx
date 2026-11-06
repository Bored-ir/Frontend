import { useId, useState } from 'react';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { TextInput } from '../../../shared/ui/primitives/Input';
import { Button } from '../../../shared/ui/primitives/Button';
import { boardCopy } from '../lib/board-copy';
import type { BoardLocale } from '../types/board-types';

export function ListNameModal({
  initialName = '',
  onSave,
  onClose,
  locale,
  rename = false,
}: {
  initialName?: string;
  onSave: (name: string) => void;
  onClose: () => void;
  locale: BoardLocale;
  rename?: boolean;
}) {
  const copy = boardCopy[locale];
  const formId = useId();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  return (
    <Modal
      open
      title={rename ? copy.renameList : copy.addList}
      size="small"
      onClose={onClose}
      description={
        locale === 'fa'
          ? 'فهرست‌ها کارهای این اسپرینت را مرتب می‌کنند.'
          : 'Give the next stage of your work a name.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button type="submit" form={formId}>
            {rename ? copy.save : copy.addList}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) {
            setError(copy.listRequired);
            return;
          }
          onSave(name.trim());
          onClose();
        }}
      >
        <TextInput
          label={copy.listName}
          value={name}
          autoFocus
          required
          onChange={(event) => setName(event.target.value)}
          {...(error ? { error } : {})}
        />
      </form>
    </Modal>
  );
}
