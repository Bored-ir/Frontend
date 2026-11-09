import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { FolderIcon, PlusIcon } from '../../../shared/ui/primitives/icons';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { entityIconOptions, type EntityIconId } from '../lib/entity-icon-registry';
import { EntityAccentIcon } from './EntityAccentIcon';

export type CreateWorkspaceValues = {
  name: string;
  description: string;
  iconId: EntityIconId;
};

export function CreateWorkspaceModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (values: CreateWorkspaceValues) => void;
}) {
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
      title="Create Workspace"
      description="Bring your boards together in one place."
      size="large"
      className="!max-w-[452px] [&>div:first-child]:px-5 [&>div:first-child]:py-5 [&>div:first-child_h2]:text-2xl [&>div:nth-child(2)]:px-5 [&>div:nth-child(2)]:py-5 [&>div:last-child]:bg-bg [&>div:last-child]:px-5 [&>div:last-child]:py-5"
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-workspace-form"
            leadingIcon={<PlusIcon className="size-4" />}
          >
            Create Workspace
          </Button>
        </>
      }
    >
      <form
        id="create-workspace-form"
        onSubmit={submit}
        className="mx-auto w-full max-w-[412px] space-y-5"
      >
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold">
            <label htmlFor="workspace-name">
              WORKSPACE NAME <span className="text-primary">*</span>
            </label>
            <span className="font-normal text-text-muted">Required</span>
          </div>
          <TextInput
            id="workspace-name"
            required
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. University Projects"
            leading={<FolderIcon className="size-5 shrink-0 text-text-muted" />}
            containerClassName="max-w-none"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold">
            <label htmlFor="workspace-description">DESCRIPTION</label>
            <span className="font-normal text-text-muted">Optional</span>
          </div>
          <Textarea
            id="workspace-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What will you organize in this Workspace?"
            containerClassName="max-w-none"
            className="min-h-[120px] resize-none"
          />
        </div>
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">ACCENT ICON</legend>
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
