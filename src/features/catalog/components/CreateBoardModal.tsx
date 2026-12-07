import { useRef, useState, type FormEvent, type ToggleEvent } from 'react';
import { getSession, useSession } from '../../../shared/api/session';
import { tr, type Language } from '../../../shared/config/locale';
import { normalizeDigits } from '../../../shared/lib/normalize-digits';
import { formErrors } from '../../../shared/lib/form-errors';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import { ChevronDownIcon } from '../../../shared/ui/primitives/icons';
import { EntityIconPicker } from '../../../shared/ui/entity-icons/EntityIconPicker';
import type { EntityIconId } from '../../../shared/ui/entity-icons/entity-icon-registry';
import { useCreateBoard, useWorkspaces } from '../hooks/useCatalog';
import { boardCreateSchema } from '../api/catalog-schemas';
import { CatalogState } from './CatalogState';
import '../catalog.css';

function revealSprintSettings(event: ToggleEvent<HTMLDetailsElement>) {
  const settings = event.currentTarget;
  if (!settings.open) return;
  const body = settings.closest('.create-board-modal-body');
  if (!body) return;

  const hiddenHeight =
    settings.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom;
  if (hiddenHeight > 0) body.scrollBy({ top: Math.ceil(hiddenHeight) + 8 });
}

export function CreateBoardModal({
  open,
  workspaceId,
  onClose,
  onCreated,
  onCreateWorkspace,
  language,
}: {
  open: boolean;
  workspaceId?: number | undefined;
  onClose: () => void;
  onCreated: (id: number) => void;
  onCreateWorkspace: () => void;
  language: Language;
}) {
  const session = useSession();
  const workspaces = useWorkspaces();
  const mutation = useCreateBoard();
  const [selectedWorkspace, setSelectedWorkspace] = useState(
    workspaceId ? String(workspaceId) : '',
  );
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [duration, setDuration] = useState('14');
  const [iconId, setIconId] = useState<EntityIconId>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submitting = useRef(false);
  function close() {
    if (!submitting.current) onClose();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    setErrors({});
    try {
      const values = boardCreateSchema.parse({
        workspace_id: Number(selectedWorkspace),
        name,
        description,
        category,
        sprint_duration_days: Number(normalizeDigits(duration)),
        icon_id: iconId,
      });
      submitting.current = true;
      const result = await mutation.mutateAsync(values);
      if (getSession().revision === session.revision) onCreated(result.id);
    } catch (error) {
      setErrors(formErrors(error));
    } finally {
      submitting.current = false;
    }
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title={tr(language, 'Create Board', 'ایجاد برد')}
      description={tr(language, 'A place for your next big idea.', 'فضایی برای ایدهٔ بعدی شما.')}
      surface="glass"
      classNames={{ body: 'create-board-modal-body' }}
      footer={
        <>
          <Button variant="outline" disabled={mutation.isPending} onClick={close}>
            {tr(language, 'Cancel', 'انصراف')}
          </Button>
          <Button
            form="create-board-form"
            type="submit"
            loading={mutation.isPending}
            disabled={!workspaces.data?.length}
          >
            {tr(language, 'Create Board', 'ایجاد برد')}
          </Button>
        </>
      }
    >
      <CatalogState
        language={language}
        surface="glass"
        pending={workspaces.isPending}
        error={workspaces.error}
        onRetry={() => {
          void workspaces.refetch();
        }}
      />
      {workspaces.data?.length === 0 ? (
        <div className="space-y-3 text-sm">
          <p>
            {tr(
              language,
              'Create a workspace before adding a board.',
              'ابتدا یک فضای کاری ایجاد کنید.',
            )}
          </p>
          <Button onClick={onCreateWorkspace}>
            {tr(language, 'Create Workspace', 'ایجاد فضای کاری')}
          </Button>
        </div>
      ) : (
        <form
          id="create-board-form"
          noValidate
          onSubmit={(event) => {
            void submit(event);
          }}
          aria-busy={mutation.isPending}
        >
          <fieldset disabled={mutation.isPending} className="space-y-4">
            <TextInput
              label={tr(language, 'BOARD NAME', 'نام برد')}
              id="board-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={255}
              {...(errors.name ? { error: errors.name } : {})}
              containerClassName="max-w-none"
              placeholder={tr(language, 'e.g. Website Redesign', 'برای نمونه: بازطراحی وب‌سایت')}
            />
            <Textarea
              label={tr(language, 'DESCRIPTION (optional)', 'توضیحات (اختیاری)')}
              id="board-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              {...(errors.description ? { error: errors.description } : {})}
              containerClassName="max-w-none"
            />
            <div className="space-y-1.5">
              <label htmlFor="board-workspace" className="text-sm font-medium">
                {tr(language, 'WORKSPACE', 'فضای کاری')}
              </label>
              <select
                id="board-workspace"
                required
                value={selectedWorkspace}
                onChange={(event) => setSelectedWorkspace(event.target.value)}
                aria-invalid={Boolean(errors.workspace_id)}
                aria-describedby="board-workspace-hint"
                className="catalog-select w-full rounded-control border border-border bg-surface-2 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <option value="">{tr(language, 'Select a workspace', 'انتخاب فضای کاری')}</option>
                {workspaces.data?.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name}
                  </option>
                ))}
              </select>
              <p id="board-workspace-hint" className="text-xs text-text-muted">
                {errors.workspace_id ??
                  tr(
                    language,
                    'Only the workspace owner can create boards. Access is checked when you submit.',
                    'فقط مالک فضای کاری می‌تواند برد ایجاد کند. دسترسی هنگام ثبت بررسی می‌شود.',
                  )}
              </p>
            </div>
            <TextInput
              label={tr(language, 'CATEGORY (optional)', 'دسته‌بندی (اختیاری)')}
              id="board-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              maxLength={100}
              {...(errors.category ? { error: errors.category } : {})}
              containerClassName="max-w-none"
            />
            <EntityIconPicker value={iconId} onChange={setIconId} language={language} />
            <details className="group" onToggle={revealSprintSettings}>
              <summary className="flex min-h-field items-center justify-between gap-3 rounded-control border border-glass-border bg-glass-field px-3 py-2 text-sm font-semibold text-text marker:content-none hover:bg-glass-strong focus-visible:outline-none focus-visible:shadow-focus [&::-webkit-details-marker]:hidden">
                <span>
                  {tr(language, 'Sprint settings', 'تنظیمات اسپرینت')}
                  <span className="block text-xs font-normal text-text-muted">
                    {tr(language, '14 days by default', 'پیش‌فرض ۱۴ روز')}
                  </span>
                </span>
                <ChevronDownIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-text-muted group-open:rotate-180"
                />
              </summary>
              <TextInput
                label={tr(language, 'SPRINT DURATION (days)', 'مدت اسپرینت (روز)')}
                id="sprint-duration"
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                inputMode="numeric"
                {...(errors.sprint_duration_days ? { error: errors.sprint_duration_days } : {})}
                containerClassName="mt-3 max-w-none"
              />
            </details>
            {errors.sprint_duration_days && (
              <p role="alert" className="text-sm text-danger-foreground">
                {errors.sprint_duration_days}
              </p>
            )}
          </fieldset>
          {errors.form && (
            <p role="alert" className="mt-3 text-sm text-danger-foreground">
              {errors.form}
            </p>
          )}
        </form>
      )}
    </Modal>
  );
}
