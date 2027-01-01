import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { SelectField, TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { glassPanelClass } from '../../../shared/ui/glass';
import { CalendarIcon, PlusIcon, TrashIcon } from '../../../shared/ui/primitives/icons';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { previewSprints } from '../lib/mock-data';
import { translations } from '../lib/translations';
import { useRetrospectiveBoard } from '../hooks/useRetrospectiveBoard';
import type { PreviewConfiguration } from '../types/retrospective';
import { RetrospectiveCard } from './RetrospectiveCard';
import { RetrospectiveAddListLane } from './RetrospectiveAddListLane';
import { RetrospectiveModal } from './RetrospectiveModal';
import { RetrospectiveShell } from './RetrospectiveShell';
import { EditAccessIcon, LockAccessIcon, ViewAccessIcon } from './RetrospectiveIcons';

export type RetrospectivePageProps = PreviewConfiguration & {
  sprintSelection?: { number: number | undefined; onChange: (number: number) => void };
};

function sampleSprintNumber(sprint: (typeof previewSprints)[number]) {
  return Number(sprint.name.match(/\d+/)?.[0]);
}

type PendingConfirmation =
  | { type: 'delete-list'; listId: string }
  | { type: 'delete-card'; columnId: string; cardId: string }
  | { type: 'reject-card'; cardId: string };

export function RetrospectivePage(props: RetrospectivePageProps) {
  return <RetrospectivePageScope key={props.pageState} {...props} />;
}

function RetrospectivePageScope(props: RetrospectivePageProps) {
  const { pageState, sprintSelection } = props;
  const [previewSprintId, setPreviewSprintId] = useState(() => previewSprints[0]?.id);

  const selectedSprint = sprintSelection
    ? previewSprints.find((sprint) => sampleSprintNumber(sprint) === sprintSelection.number)
    : previewSprints.find((sprint) => sprint.id === previewSprintId);

  const board = useRetrospectiveBoard(
    { startEmpty: pageState === 'empty' || !selectedSprint },
    sprintSelection ? (selectedSprint?.id ?? 'unavailable') : 'preview',
  );

  function changeSprint(id: string) {
    const sprint = previewSprints.find((entry) => entry.id === id);
    if (!sprint) return;

    if (sprintSelection) {
      sprintSelection.onChange(sampleSprintNumber(sprint));
    } else {
      setPreviewSprintId(id);
    }
  }

  return (
    <RetrospectivePageContent
      key={sprintSelection ? selectedSprint?.id : 'preview'}
      {...props}
      selectedSprint={selectedSprint}
      board={board}
      changeSprint={changeSprint}
    />
  );
}

function RetrospectivePageContent({
  theme,
  role,
  pageState,
  language,
  sprintSelection,
  selectedSprint,
  board,
  changeSprint,
}: RetrospectivePageProps & {
  selectedSprint: (typeof previewSprints)[number] | undefined;
  board: ReturnType<typeof useRetrospectiveBoard>;
  changeSprint: (id: string) => void;
}) {
  const copy = translations[language];
  const isOwner = role === 'owner';
  const developerForbidden = !isOwner && board.accessMode === 'disable';
  const Page = sprintSelection ? 'section' : 'main';
  const [modal, setModal] = useState<'comment' | 'column' | 'edit-column' | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null);
  const [commentColumn, setCommentColumn] = useState('');
  const [commentText, setCommentText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [mobileColumnId, setMobileColumnId] = useState(board.columns[0]?.id ?? '');
  const [columnName, setColumnName] = useState('');
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [firstComment, setFirstComment] = useState('');
  const [formError, setFormError] = useState('');
  const [newContentAdded, setNewContentAdded] = useState(false);
  const currentUserId = 'sarah';
  const effectiveState =
    pageState === 'loading' ? 'loading' : developerForbidden ? 'forbidden' : pageState;
  const emptyState = effectiveState === 'empty' && !(isOwner && newContentAdded);
  const canComment = isOwner || (board.accessMode === 'edit' && role === 'developer');
  const canReact = isOwner || (board.accessMode === 'edit' && role === 'developer');
  const renderColumnTitle = (title: string) => <bdi dir="ltr">{title}</bdi>;
  const sprintName = (sprint: (typeof previewSprints)[number]) => {
    const number = sprint.name.match(/\d+/)?.[0] ?? '';
    const localizedName =
      language === 'fa'
        ? `${copy.sprint} ${number.replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]!)}`
        : sprint.name;
    return sprint.status === 'active' ? `${localizedName} (${copy.active})` : localizedName;
  };
  const sprintDateLabel =
    selectedSprint &&
    (language === 'fa'
      ? ({
          'sprint-09': copy.sprint09Date,
          'sprint-08': copy.sprint08Date,
          'sprint-07': copy.sprint07Date,
        }[selectedSprint.id] ?? selectedSprint.dateLabel)
      : selectedSprint.dateLabel);
  const visibleCards = (columnId: string) => {
    const column = board.columns.find((item) => item.id === columnId);
    if (!column) return [];
    return column.cards.filter((card) => {
      const canSeeCard =
        card.approval !== 'rejected' &&
        (isOwner ||
          (card.approval === 'accepted' &&
            (card.isListCreatorComment === true || card.visibleToDevelopers === true)));
      return canSeeCard;
    });
  };
  const activeMobileColumn =
    board.columns.find((column) => column.id === mobileColumnId) ?? board.columns[0];
  const accessModeOrder = ['disable', 'view', 'edit'] as const;
  const accessModeIcon = {
    disable: <LockAccessIcon className="retro-field-icon" />,
    view: <ViewAccessIcon className="retro-field-icon" />,
    edit: <EditAccessIcon className="retro-field-icon" />,
  }[board.accessMode];
  const accessModeLabel = `${copy.mode}: ${copy[board.accessMode]}`;

  function cycleAccessMode() {
    const currentIndex = accessModeOrder.indexOf(board.accessMode);
    board.setAccessMode(accessModeOrder[(currentIndex + 1) % accessModeOrder.length]!);
  }

  function deleteColumn(columnId: string) {
    if (mobileColumnId === columnId) {
      const index = board.columns.findIndex((column) => column.id === columnId);
      const nextColumn = board.columns[index + 1] ?? board.columns[index - 1];
      setMobileColumnId(nextColumn?.id ?? '');
    }
    board.deleteColumn(columnId);
  }

  function confirmPendingAction() {
    if (!pendingConfirmation) return;

    switch (pendingConfirmation.type) {
      case 'delete-list':
        deleteColumn(pendingConfirmation.listId);
        break;
      case 'delete-card':
        board.deleteComment(
          pendingConfirmation.columnId,
          pendingConfirmation.cardId,
          currentUserId,
        );
        break;
      case 'reject-card':
        board.setApproval(pendingConfirmation.cardId, 'rejected');
        break;
    }

    setPendingConfirmation(null);
  }

  const confirmationCopy = pendingConfirmation
    ? {
        title:
          copy[
            pendingConfirmation.type === 'delete-list'
              ? 'deleteListTitle'
              : pendingConfirmation.type === 'delete-card'
                ? 'deleteCardTitle'
                : 'rejectCardTitle'
          ],
        message:
          copy[
            pendingConfirmation.type === 'delete-list'
              ? 'deleteListMessage'
              : pendingConfirmation.type === 'delete-card'
                ? 'deleteCardMessage'
                : 'rejectCardMessage'
          ],
        confirmLabel:
          pendingConfirmation.type === 'reject-card' ? copy.confirmReject : copy.confirmDelete,
      }
    : null;

  function openModal(which: 'comment' | 'column', columnId?: string) {
    setFormError('');
    setEditingColumnId(null);
    if (which === 'comment') {
      setCommentText('');
      setCommentColumn(columnId ?? board.columns[0]?.id ?? '');
      setAnonymous(false);
    } else {
      setColumnName('');
      setFirstComment('');
    }
    setModal(which);
  }

  function openEditColumn(columnId: string, title: string) {
    setFormError('');
    setEditingColumnId(columnId);
    setColumnName(title);
    setFirstComment('');
    setModal('edit-column');
  }

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canComment || !commentColumn || !commentText.trim()) {
      setFormError(copy.required);
      return;
    }
    board.addComment(commentColumn, commentText, role, anonymous);
    setNewContentAdded(true);
    setModal(null);
  }

  function submitColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner || !columnName.trim()) {
      setFormError(copy.required);
      return;
    }

    if (modal === 'edit-column') {
      if (!editingColumnId) {
        setFormError(copy.required);
        return;
      }
      board.renameColumn(editingColumnId, columnName);
    } else {
      if (!firstComment.trim()) {
        setFormError(copy.required);
        return;
      }
      board.addColumn(columnName, firstComment, role);
      setNewContentAdded(true);
    }

    setEditingColumnId(null);
    setModal(null);
  }

  const sprintOptions = previewSprints.map((sprint) => ({
    value: sprint.id,
    label: sprintName(sprint),
  }));
  if (sprintSelection && !selectedSprint) {
    const formatted =
      sprintSelection.number === undefined
        ? ''
        : new Intl.NumberFormat(language === 'fa' ? 'fa-IR' : 'en', { useGrouping: false }).format(
            sprintSelection.number,
          );
    sprintOptions.unshift({
      value: 'unavailable',
      label: formatted ? `${copy.sprint} ${formatted}` : copy.sprint,
    });
  }

  if (effectiveState === 'loading') {
    return (
      <RetrospectiveShell language={language} theme={theme} embedded={Boolean(sprintSelection)}>
        <Page
          id="retro"
          dir={language === 'fa' ? 'rtl' : 'ltr'}
          lang={language}
          className="retro-main retro-state-main p-6 text-text"
        >
          <p className="retro-state-message" role="status">
            {copy.loading}
          </p>
        </Page>
      </RetrospectiveShell>
    );
  }

  return (
    <RetrospectiveShell language={language} theme={theme} embedded={Boolean(sprintSelection)}>
      <Page
        id="retro"
        dir={language === 'fa' ? 'rtl' : 'ltr'}
        lang={language}
        className="retro-main overflow-x-hidden px-4 py-5 text-text sm:px-6 sm:py-7 lg:px-8"
      >
        <div className="mx-auto w-full max-w-360">
          {sprintSelection && <Badge className="mb-2">{copy.sampleNotice}</Badge>}
          <header className="retro-page-heading mb-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <h1 className={`retro-page-title${language === 'fa' ? ' retro-page-title--fa' : ''}`}>
              {language === 'en' ? (
                <>
                  <span className="sr-only">{copy.title}</span>
                  <span aria-hidden="true">{copy.titleLine1}</span>
                  <span aria-hidden="true">{copy.titleLine2}</span>
                  <span aria-hidden="true">{copy.titleLine3}</span>
                </>
              ) : (
                <>
                  <span className="sr-only">{copy.title}</span>
                  <span aria-hidden="true">{copy.titleLine1}</span>
                  <span aria-hidden="true">{copy.titleLine2}</span>
                  <span aria-hidden="true">{copy.titleLine3}</span>
                </>
              )}
            </h1>
            <div className="retro-sprint-controls">
              <div className="retro-sprint-select" data-testid="sprint-selector">
                <SelectField
                  label={copy.sprint}
                  value={selectedSprint?.id ?? 'unavailable'}
                  onValueChange={changeSprint}
                  className="retro-sprint-select__trigger"
                  containerClassName="retro-sprint-select__field"
                  options={sprintOptions}
                />
                {isOwner && selectedSprint ? (
                  <button
                    type="button"
                    className="retro-access-toggle"
                    data-testid="access-mode"
                    data-mode={board.accessMode}
                    aria-label={accessModeLabel}
                    title={accessModeLabel}
                    onClick={cycleAccessMode}
                  >
                    {accessModeIcon}
                  </button>
                ) : null}
              </div>
              {selectedSprint && (
                <time className="retro-sprint-date" aria-label={copy.date}>
                  <CalendarIcon className="retro-field-icon retro-sprint-date__icon" />
                  <bdi dir={language === 'fa' ? 'rtl' : 'ltr'}>{sprintDateLabel}</bdi>
                </time>
              )}
            </div>
          </header>

          {!selectedSprint && (
            <p className="retro-state-message" role="status">
              {copy.noSprintSample}
            </p>
          )}
          {selectedSprint && effectiveState === 'forbidden' ? (
            <section className="retro-state-area" aria-live="polite">
              <p className="retro-state-message">{copy.forbidden}</p>
            </section>
          ) : null}

          {selectedSprint && emptyState ? (
            <section
              className={`retro-empty-state${isOwner ? ' retro-empty-state--owner' : ''}`}
              aria-live="polite"
            >
              {isOwner ? (
                <div
                  dir={language === 'fa' ? 'rtl' : 'ltr'}
                  className="retro-board-track retro-empty-board"
                >
                  <RetrospectiveAddListLane
                    label={copy.addList}
                    onClick={() => openModal('column')}
                  />
                </div>
              ) : (
                <p className="retro-state-message">{copy.empty}</p>
              )}
            </section>
          ) : null}

          {selectedSprint &&
          (effectiveState === 'normal' ||
            (effectiveState === 'empty' && isOwner && newContentAdded)) ? (
            <section aria-label={copy.title}>
              <div className="retro-mobile-categories" role="group" aria-label={copy.selectColumn}>
                {board.columns.map((column) => (
                  <button
                    key={column.id}
                    type="button"
                    aria-pressed={activeMobileColumn?.id === column.id}
                    onClick={() => setMobileColumnId(column.id)}
                    className="retro-category-tab"
                  >
                    {renderColumnTitle(column.title)}
                  </button>
                ))}
                {isOwner ? (
                  <button
                    type="button"
                    className="retro-category-tab retro-category-tab--add"
                    onClick={() => openModal('column')}
                  >
                    <PlusIcon className="size-3.5" />
                    {copy.addList}
                  </button>
                ) : null}
              </div>
              <div className="retro-board-track">
                {board.columns.map((column) => (
                  <section
                    key={column.id}
                    aria-label={column.title}
                    className={`${glassPanelClass} retro-column${activeMobileColumn?.id === column.id ? ' retro-column--active-mobile' : ''}`}
                  >
                    <header className="retro-column__header">
                      <h2 className="min-w-0 flex-1 text-sm font-semibold text-text wrap-anywhere">
                        {renderColumnTitle(column.title)}
                      </h2>
                      {isOwner ? (
                        <div className="retro-column__actions">
                          <button
                            type="button"
                            aria-label={`${copy.editList} ${column.title}`}
                            title={`${copy.editList} ${column.title}`}
                            onClick={() => openEditColumn(column.id, column.title)}
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-danger-soft hover:text-danger-foreground focus-visible:shadow-focus"
                          >
                            <EditAccessIcon className="size-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`${copy.deleteColumn} ${column.title}`}
                            title={`${copy.deleteColumn} ${column.title}`}
                            onClick={() =>
                              setPendingConfirmation({ type: 'delete-list', listId: column.id })
                            }
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-danger-soft hover:text-danger-foreground focus-visible:shadow-focus"
                          >
                            <TrashIcon className="size-4" />
                          </button>
                        </div>
                      ) : null}
                    </header>
                    <div className="retro-column__cards">
                      {visibleCards(column.id).map((card) => (
                        <RetrospectiveCard
                          key={card.id}
                          card={card}
                          role={role}
                          currentUserId={currentUserId}
                          isOwner={isOwner}
                          canReact={canReact}
                          copy={copy}
                          language={language}
                          onApproval={(approval) =>
                            approval === 'rejected'
                              ? setPendingConfirmation({ type: 'reject-card', cardId: card.id })
                              : board.setApproval(card.id, approval)
                          }
                          onReaction={(reaction) => board.toggleReaction(card.id, role, reaction)}
                          onVisibilityChange={(visible) =>
                            board.setCommentVisibility(card.id, visible)
                          }
                          onDelete={() =>
                            setPendingConfirmation({
                              type: 'delete-card',
                              columnId: column.id,
                              cardId: card.id,
                            })
                          }
                        />
                      ))}
                    </div>
                    {canComment ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        leadingIcon={<PlusIcon className="size-3.5" />}
                        className="retro-add-comment mt-3 w-full"
                        onClick={() => openModal('comment', column.id)}
                      >
                        {copy.addComment}
                      </Button>
                    ) : null}
                  </section>
                ))}
                {isOwner ? (
                  <RetrospectiveAddListLane
                    label={copy.addList}
                    onClick={() => openModal('column')}
                  />
                ) : null}
              </div>
            </section>
          ) : null}
        </div>

        <RetrospectiveModal
          open={modal === 'comment'}
          onClose={() => setModal(null)}
          title={copy.newComment}
          closeLabel={copy.close}
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setModal(null)}>
                {copy.cancel}
              </Button>
              <Button size="sm" type="submit" form="retrospective-comment-form">
                {copy.publish}
              </Button>
            </>
          }
        >
          <form
            id="retrospective-comment-form"
            className="retro-modal-form space-y-4"
            onSubmit={submitComment}
          >
            <fieldset className="space-y-2">
              <legend className="retro-modal-label">{copy.selectColumn}</legend>
              <div className="flex flex-wrap gap-2">
                {board.columns.map((column) => (
                  <label key={column.id} className="retro-category-choice">
                    <input
                      className="peer sr-only"
                      type="radio"
                      name="retrospective-column"
                      value={column.id}
                      checked={commentColumn === column.id}
                      onChange={() => setCommentColumn(column.id)}
                    />
                    <span className="retro-category-choice__label">
                      {renderColumnTitle(column.title)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Textarea
              label={copy.feedbackContent}
              containerClassName="retro-modal-field"
              placeholder={copy.commentPlaceholder}
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              required
            />
            <Checkbox
              label={copy.submitAnonymously}
              checked={anonymous}
              onChange={(event) => setAnonymous(event.target.checked)}
              className="text-xs"
            />
            {formError ? (
              <p role="alert" className="text-sm text-danger-foreground">
                {formError}
              </p>
            ) : null}
          </form>
        </RetrospectiveModal>

        <RetrospectiveModal
          open={modal === 'column' || modal === 'edit-column'}
          onClose={() => setModal(null)}
          title={modal === 'edit-column' ? copy.editList : copy.newList}
          closeLabel={copy.close}
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setModal(null)}>
                {copy.cancel}
              </Button>
              <Button size="sm" type="submit" form="retrospective-column-form">
                {modal === 'edit-column' ? copy.save : copy.publish}
              </Button>
            </>
          }
        >
          <form
            id="retrospective-column-form"
            className="retro-modal-form space-y-4"
            onSubmit={submitColumn}
          >
            <TextInput
              label={copy.columnName}
              containerClassName="retro-modal-field"
              value={columnName}
              onChange={(event) => setColumnName(event.target.value)}
              required
            />
            {modal === 'column' ? (
              <Textarea
                label={copy.firstComment}
                className="retro-list-textarea"
                rows={2}
                containerClassName="retro-modal-field"
                value={firstComment}
                onChange={(event) => setFirstComment(event.target.value)}
                required
              />
            ) : null}
            {formError ? (
              <p role="alert" className="text-sm text-danger-foreground">
                {formError}
              </p>
            ) : null}
          </form>
        </RetrospectiveModal>

        <Modal
          open={pendingConfirmation !== null}
          onClose={() => setPendingConfirmation(null)}
          title={confirmationCopy?.title ?? ''}
          {...(confirmationCopy ? { description: confirmationCopy.message } : {})}
          surface="glass"
          tone="danger"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setPendingConfirmation(null)}>
                {copy.cancel}
              </Button>
              <Button variant="danger" size="sm" onClick={confirmPendingAction}>
                {confirmationCopy?.confirmLabel}
              </Button>
            </>
          }
        />
      </Page>
    </RetrospectiveShell>
  );
}
