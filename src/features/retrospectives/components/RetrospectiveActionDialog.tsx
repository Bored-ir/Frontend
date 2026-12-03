import { useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import type { Language } from '../../../shared/config/locale';
import { SprintRequestError } from '../../../shared/ui/feedback/SprintRequestState';
import { Button } from '../../../shared/ui/primitives/Button';
import { Checkbox } from '../../../shared/ui/primitives/Checkbox';
import { TextInput, Textarea } from '../../../shared/ui/primitives/Input';
import type { RetroEntry, RetroList } from '../api/retrospective-schemas';
import type { RetroController } from '../hooks/useRetrospectiveQueries';
import { retroApiCopy, translations } from '../lib/translations';
import { RetrospectiveModal } from './RetrospectiveModal';

export type RetroAction =
  | { kind: 'addList' | 'deleteRetro' }
  | { kind: 'renameList' | 'deleteList' | 'comment'; list: RetroList }
  | { kind: 'deleteEntry'; entry: RetroEntry };

export function RetrospectiveActionDialog({
  action,
  language,
  controller,
  onClose,
  onSaved,
  isAdmin,
}: {
  action: RetroAction;
  language: Language;
  controller: RetroController;
  onClose: () => void;
  onSaved: () => void;
  isAdmin: boolean;
}) {
  const { retro, permissions, writer, actions } = controller;
  const copy = translations[language];
  const apiCopy = retroApiCopy[language];
  const [name, setName] = useState(action.kind === 'renameList' ? action.list.name : '');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const editingList = action.kind === 'renameList' || action.kind === 'addList';
  const list =
    'list' in action ? retro?.lists.find((item) => item.id === action.list.id) : undefined;
  const entry =
    action.kind === 'deleteEntry'
      ? retro?.lists
          .find((lane) => lane.id === action.entry.retrospective_list)
          ?.entries.find((item) => item.id === action.entry.id)
      : undefined;
  const duplicate =
    editingList &&
    retro?.lists.some(
      (item) => item.id !== list?.id && item.name.toLowerCase() === name.trim().toLowerCase(),
    );
  const titles = {
    addList: copy.newList,
    renameList: copy.editList,
    comment: copy.newComment,
    deleteRetro: apiCopy.deleteRetro,
    deleteList: copy.deleteListTitle,
    deleteEntry: copy.deleteComment,
  };
  const messages = {
    deleteRetro: apiCopy.deleteRetroMessage,
    deleteList: apiCopy.deleteListMessage,
    deleteEntry: apiCopy.deleteEntryMessage,
  };
  const confirmation =
    action.kind === 'deleteRetro' || action.kind === 'deleteList' || action.kind === 'deleteEntry';
  const allowed = Boolean(
    retro &&
    (action.kind === 'deleteRetro'
      ? isAdmin
      : action.kind === 'deleteEntry'
        ? entry?.can_delete
        : action.kind === 'comment'
          ? list && permissions?.canComment
          : (action.kind === 'addList' || list) && permissions?.canManageLists),
  );

  async function submit() {
    if (!allowed || writer.busy) return;
    if (
      (editingList && !name.trim()) ||
      ((action.kind === 'comment' || action.kind === 'addList') && !content.trim())
    ) {
      setInvalid(true);
      return;
    }
    if (duplicate) return;
    let saved = false;
    switch (action.kind) {
      case 'addList':
        saved = await actions.addList({ name, description, initial_comment: content });
        break;
      case 'renameList':
        if (list) saved = name.trim() === list.name || (await actions.renameList(list, name));
        break;
      case 'comment':
        if (list) saved = await actions.addEntry(list, { content, is_anonymous: anonymous });
        break;
      case 'deleteList':
        if (list) saved = await actions.removeList(list);
        break;
      case 'deleteEntry':
        if (entry) saved = await actions.removeEntry(entry);
        break;
      case 'deleteRetro':
        saved = await actions.remove();
        break;
    }
    if (saved) onSaved();
  }

  const listError =
    editingList &&
    writer.error instanceof ApiError &&
    writer.error.status === 400 &&
    'name' in (writer.error.body ?? {});
  const errorMessage =
    duplicate || listError
      ? apiCopy.duplicateList
      : invalid
        ? copy.required
        : !allowed && !writer.busy && !writer.error
          ? apiCopy.permissionChanged
          : undefined;

  return (
    <RetrospectiveModal open title={titles[action.kind]} onClose={onClose} closeLabel={copy.close}>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <fieldset
          disabled={writer.busy}
          className="grid min-w-0 gap-3"
          onChange={() => {
            if (invalid) setInvalid(false);
            if (writer.error) writer.reset();
          }}
        >
          {'deleteRetro' === action.kind ||
          'deleteList' === action.kind ||
          'deleteEntry' === action.kind ? (
            <p className="text-sm text-text">{messages[action.kind]}</p>
          ) : null}
          {editingList && (
            <TextInput
              label={copy.columnName}
              maxLength={100}
              value={name}
              dir="auto"
              required
              onChange={(event) => setName(event.target.value)}
            />
          )}
          {action.kind === 'addList' && (
            <Textarea
              label={apiCopy.listDescription}
              rows={2}
              value={description}
              dir="auto"
              onChange={(event) => setDescription(event.target.value)}
            />
          )}
          {(action.kind === 'comment' || action.kind === 'addList') && (
            <Textarea
              label={action.kind === 'comment' ? copy.comment : copy.firstComment}
              rows={4}
              value={content}
              required
              dir="auto"
              onChange={(event) => setContent(event.target.value)}
            />
          )}
          {action.kind === 'comment' && (
            <Checkbox
              label={copy.submitAnonymously}
              checked={anonymous}
              onChange={(event) => setAnonymous(event.target.checked)}
            />
          )}
        </fieldset>
        <SprintRequestError
          error={writer.error}
          language={language}
          {...(errorMessage ? { message: errorMessage } : {})}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button
            type="submit"
            variant={confirmation ? 'danger' : 'primary'}
            disabled={!allowed || writer.busy || Boolean(duplicate)}
          >
            {confirmation ? copy.confirmDelete : copy.save}
          </Button>
        </div>
      </form>
    </RetrospectiveModal>
  );
}
