import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { FolderIcon, PlusIcon } from '../../../shared/ui/primitives/icons';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import { Modal } from '../../../shared/ui/overlays/Modal';
import {
  entityIconOptions,
  type EntityIconId,
} from '../../../shared/ui/entity-icons/entity-icon-registry';
import { EntityAccentIcon } from './EntityAccentIcon';
import { homeCopy, type HomeLanguage } from '../lib/home-copy';

export type CreateWorkspaceValues = {
  name: string;
  description: string;
  iconId: EntityIconId;
};

export function CreateWorkspaceModal({
  open,
  onClose,
  onCreate,
  language,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (values: CreateWorkspaceValues) => void;
  language: HomeLanguage;
}) {
  const copy = homeCopy[language];
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIconId, setSelectedIconId] = useState<EntityIconId>(1);

  function close() {
    setName('');
    setDescription('');
    setSelectedIconId(1);
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onCreate({ name: trimmedName, description: description.trim(), iconId: selectedIconId });
    close();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={copy.createTitle}
      description={copy.createDescription}
      size="small"
      surface="glass"
      className="home-workspace-modal !max-w-[452px]"
      footer={
        <>
          <Button variant="outline" surface="glass" onClick={close}>
            {copy.cancel}
          </Button>
          <Button
            type="submit"
            form="create-workspace-form"
            surface="glass"
            leadingIcon={<PlusIcon className="size-4" />}
          >
            {copy.createWorkspace}
          </Button>
        </>
      }
    >
      <form id="create-workspace-form" onSubmit={submit} className="mx-auto w-full space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold">
            <label htmlFor="workspace-name">
              {copy.workspaceName} <span className="text-primary">*</span>
            </label>
            <span className="font-normal text-text-muted">{copy.required}</span>
          </div>
          <TextInput
            id="workspace-name"
            surface="glass"
            required
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={copy.namePlaceholder}
            leading={<FolderIcon className="size-5 shrink-0 text-text-muted" />}
            containerClassName="max-w-none"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold">
            <label htmlFor="workspace-description">{copy.description}</label>
            <span className="font-normal text-text-muted">{copy.optional}</span>
          </div>
          <Textarea
            id="workspace-description"
            surface="glass"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={copy.descriptionPlaceholder}
            containerClassName="max-w-none"
            className="min-h-[120px] resize-none"
          />
        </div>
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">{copy.accentIcon}</legend>
          <div className="mx-auto grid w-fit grid-cols-[repeat(4,3rem)] gap-x-1 gap-y-2 sm:grid-cols-[repeat(8,3rem)]">
            {entityIconOptions.map(({ id: iconId, label }) => {
              const selected = selectedIconId === iconId;
              return (
                <button
                  key={iconId}
                  type="button"
                  aria-label={`${label} icon`}
                  aria-pressed={selected}
                  onClick={() => setSelectedIconId(iconId)}
                  className={`flex size-12 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:shadow-focus ${selected ? 'ring-2 ring-primary' : ''}`}
                >
                  <EntityAccentIcon iconId={iconId} size="picker" />
                </button>
              );
            })}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
