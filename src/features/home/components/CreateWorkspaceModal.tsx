import { useRef, useState, type FormEvent } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { EntityIconPicker } from '../../../shared/ui/entity-icons/EntityIconPicker';
import type { EntityIconId } from '../../../shared/ui/entity-icons/entity-icon-registry';
import { homeCopy, type HomeLanguage } from '../lib/home-copy';
import { formErrors } from '../../../shared/lib/form-errors';
import { tr } from '../../../shared/config/locale';

export type CreateWorkspaceValues = { name: string; description: string; iconId: EntityIconId };
export function CreateWorkspaceModal({
  open,
  onClose,
  onCreate,
  language,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (values: CreateWorkspaceValues) => Promise<void>;
  language: HomeLanguage;
}) {
  const copy = homeCopy[language];
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconId, setIconId] = useState<EntityIconId>(1);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function close() {
    if (submitting.current) return;
    setName('');
    setDescription('');
    setIconId(1);
    setErrors({});
    onClose();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    if (!name.trim() || name.trim().length > 150) {
      setErrors({
        name: tr(
          language,
          'Enter a name of 1–150 characters.',
          'نامی بین ۱ تا ۱۵۰ نویسه وارد کنید.',
        ),
      });
      return;
    }
    submitting.current = true;
    setPending(true);
    setErrors({});
    try {
      await onCreate({ name: name.trim(), description: description.trim(), iconId });
      submitting.current = false;
      close();
    } catch (error) {
      setErrors(formErrors(error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title={copy.createTitle}
      description={copy.createDescription}
      size="standard"
      surface="glass"
      footer={
        <>
          <Button variant="outline" disabled={pending} onClick={close}>
            {copy.cancel}
          </Button>
          <Button type="submit" form="create-workspace-form" loading={pending}>
            {copy.createWorkspace}
          </Button>
        </>
      }
    >
      <form
        id="create-workspace-form"
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
        aria-busy={pending}
      >
        <fieldset disabled={pending} className="space-y-4">
          <TextInput
            label={copy.workspaceName}
            id="workspace-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={150}
            required
            autoComplete="off"
            {...(errors.name ? { error: errors.name } : {})}
            placeholder={copy.namePlaceholder}
            containerClassName="max-w-none"
          />
          <Textarea
            label={copy.description}
            id="workspace-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            {...(errors.description ? { error: errors.description } : {})}
            placeholder={copy.descriptionPlaceholder}
            containerClassName="max-w-none"
          />
          <EntityIconPicker value={iconId} onChange={setIconId} language={language} />
        </fieldset>
        {errors.form && (
          <p role="alert" className="mt-3 text-sm text-danger-foreground">
            {errors.form}
          </p>
        )}
      </form>
    </Modal>
  );
}
