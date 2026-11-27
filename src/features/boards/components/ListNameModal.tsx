import { useId, useRef, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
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
  onSave: (name: string) => void | Promise<void>;
  onClose: () => void;
  locale: BoardLocale;
  rename?: boolean;
}) {
  const copy = boardCopy[locale];
  const formId = useId();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  return (
    <Modal
      open
      title={rename ? copy.renameList : copy.addList}
      size="small"
      onClose={() => {
        if (!submitting.current) onClose();
      }}
      description={
        locale === 'fa'
          ? 'فهرست‌ها کارهای این اسپرینت را مرتب می‌کنند.'
          : 'Give the next stage of your work a name.'
      }
      footer={
        <>
          <Button disabled={pending} variant="ghost" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button disabled={pending} type="submit" form={formId}>
            {rename ? copy.save : copy.addList}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (submitting.current) return;
          if (!name.trim()) {
            setError(copy.listRequired);
            return;
          }
          submitting.current = true;
          setPending(true);
          setError('');
          try {
            await onSave(name.trim());
            onClose();
          } catch (error) {
            const detail = error instanceof ApiError ? `${error.message} ` : '';
            setError(
              locale === 'fa'
                ? 'ذخیره انجام نشد. نام حفظ شده؛ دوباره تلاش کنید.'
                : `Could not save the list. ${detail}Your name is preserved; please try again.`,
            );
          } finally {
            submitting.current = false;
            setPending(false);
          }
        }}
      >
        <TextInput
          label={copy.listName}
          value={name}
          autoFocus
          required
          maxLength={255}
          disabled={pending}
          onChange={(event) => setName(event.target.value)}
          {...(error ? { error } : {})}
        />
      </form>
    </Modal>
  );
}
