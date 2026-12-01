import { useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../shared/ui/primitives/Button';
import { useApiSession, useSession } from '../../../shared/api/session';
import { taskApi } from '../api/task-api';
import {
  mapTaskAttachment,
  mapTaskComment,
  mapTaskDetail,
  mapTaskLabel,
} from '../api/task-adapters';
import { asCardTask, type TaskLabelColor } from '../lib/card-defaults';
import { labelColorToHex } from '../lib/label-colors';
import { taskKeys, useTaskDetails, useTaskLabels } from '../hooks/useTaskApi';
import { TaskDetailsPanel, type TaskDetailsPanelProps } from './TaskDetailsPanel';
import type { TaskChecklistAction, TaskInput } from '../types/task-types';

export function ApiTaskDetailsPanel({
  boardId,
  onChecklist,
  capabilities,
  mutationPending = false,
  onEditComment,
  onDeleteComment,
  ...props
}: TaskDetailsPanelProps & {
  boardId: number;
  capabilities?:
    | {
        checklistToggle: boolean;
        checklistManagement: boolean;
        comments: boolean;
        commentModeration: boolean;
      }
    | undefined;
  onChecklist: (id: string, action: TaskChecklistAction) => Promise<void>;
  onEditComment: (id: string, commentId: string, body: string) => Promise<void>;
  onDeleteComment: (id: string, commentId: string) => Promise<void>;
}) {
  const session = useApiSession();
  const { accountId } = useSession();
  const client = useQueryClient();
  const cardId = props.open && props.task ? props.task.backendId : null;
  const queries = useTaskDetails(boardId, cardId);
  const labelsQuery = useTaskLabels(boardId);
  const fa = props.locale === 'fa';
  const denied =
    queries.detail.error &&
    'status' in queries.detail.error &&
    [403, 404].includes(Number(queries.detail.error.status));
  const detailTask =
    props.task && queries.detail.data && !denied
      ? mapTaskDetail(queries.detail.data, props.task)
      : props.task;
  const ready = Boolean(queries.detail.data) && !denied;
  const canComment = Boolean(capabilities?.comments) && ready && !mutationPending;
  const canModerateComments = Boolean(capabilities?.commentModeration) && !mutationPending;
  const task =
    detailTask && ready
      ? {
          ...detailTask,
          comments: queries.comments.data
            ? queries.comments.data.map(mapTaskComment)
            : detailTask.comments,
        }
      : detailTask;
  const boardLabels =
    labelsQuery.data?.map(mapTaskLabel) ??
    task?.labels?.map((label) => ({
      id: label.id,
      name: label.name,
      color: (label.color as TaskLabelColor | undefined) ?? 'blue',
    })) ??
    [];
  const attachments = (queries.attachments.data ?? []).map(mapTaskAttachment);

  async function invalidateLabels() {
    await client.invalidateQueries({ queryKey: taskKeys.labels(session.scope, boardId) });
  }

  async function invalidateAttachments() {
    if (!cardId) return;
    await client.invalidateQueries({
      queryKey: taskKeys.attachments(session.scope, boardId, cardId),
    });
  }

  async function invalidateCardDetail() {
    if (!cardId) return;
    await client.invalidateQueries({
      queryKey: taskKeys.detail(session.scope, boardId, cardId),
    });
  }

  async function handleUpdate(id: string, changes: Partial<TaskInput>) {
    const checklistChanged = Boolean(changes.checklist);
    if (checklistChanged && task) {
      const canToggle = Boolean(capabilities?.checklistToggle) && !mutationPending;
      const canManage = Boolean(capabilities?.checklistManagement) && !mutationPending;
      if (canToggle || canManage) {
        const view = asCardTask(task);
        const next = changes.checklist ?? [];
        const prev = view.checklist;
        const prevById = new Map(prev.map((item) => [item.id, item]));
        const nextById = new Map(next.map((item) => [item.id, item]));
        const checklistId = task.checklistId;
        if (checklistId) {
          for (const item of prev) {
            if (!nextById.has(item.id) && canManage) {
              await onChecklist(id, { type: 'remove-item', id: Number(item.id) });
            }
          }
          for (const item of next) {
            const prior = prevById.get(item.id);
            if (!prior) {
              if (canManage && item.label.trim()) {
                await onChecklist(id, {
                  type: 'add-item',
                  id: checklistId,
                  content: item.label.trim(),
                });
              }
              continue;
            }
            if (prior.label !== item.label && canManage) {
              await onChecklist(id, {
                type: 'update-item',
                id: Number(item.id),
                content: item.label,
              });
            }
            if (prior.completed !== item.completed && canToggle) {
              await onChecklist(id, {
                type: 'update-item',
                id: Number(item.id),
                is_completed: item.completed,
              });
            }
          }
        }
      }
    }
    const rest = { ...changes };
    delete rest.checklist;
    if (Object.keys(rest).length === 0) return;
    await props.onUpdate(id, rest);
  }

  return (
    <TaskDetailsPanel
      {...props}
      task={task}
      people={
        ready && queries.detail.data
          ? [
              ...props.people,
              ...queries.detail.data.assignees.map((person) => ({
                id: String(person.id),
                backendId: person.id,
                name: person.display_name,
              })),
            ]
          : props.people
      }
      labels={boardLabels}
      attachments={attachments}
      readOnly={props.readOnly || !ready}
      mutationPending={mutationPending}
      canToggleChecklist={Boolean(capabilities?.checklistToggle) && ready}
      features={{
        attachments: true,
        labelColors: true,
        ...props.features,
      }}
      onUpdate={handleUpdate}
      canComment={canComment}
      canModerateComments={canModerateComments}
      accountId={accountId}
      {...(canComment
        ? {
            onEditComment,
            onDeleteComment,
          }
        : {})}
      onComment={async (id, body) => {
        if (!canComment) return;
        await props.onComment(id, body);
      }}
      onCreateLabel={async ({ name, color }) => {
        const created = await taskApi.createLabel(boardId, name, labelColorToHex(color));
        await invalidateLabels();
        return mapTaskLabel(created);
      }}
      onUpdateLabel={async ({ id, name, color }) => {
        await taskApi.updateLabel(boardId, Number(id), {
          name,
          color: labelColorToHex(color),
        });
        await invalidateLabels();
      }}
      onDeleteLabel={async (id) => {
        await taskApi.removeLabel(boardId, Number(id));
        await invalidateLabels();
      }}
      onCreateChecklist={async (title) => {
        if (!task || !capabilities?.checklistManagement || mutationPending) return;
        await onChecklist(task.id, { type: 'create', title });
        await invalidateCardDetail();
      }}
      onRenameChecklist={async (id, title) => {
        if (!task || !capabilities?.checklistManagement || mutationPending) return;
        await onChecklist(task.id, { type: 'rename', id: Number(id), title });
        await invalidateCardDetail();
      }}
      onDeleteChecklist={async (id) => {
        if (!task || !capabilities?.checklistManagement || mutationPending) return;
        await onChecklist(task.id, { type: 'remove', id: Number(id) });
        await invalidateCardDetail();
      }}
      onUploadAttachments={async (files) => {
        if (!cardId) return;
        const uploaded = await taskApi.uploadAttachments(cardId, files);
        client.setQueryData(taskKeys.attachments(session.scope, boardId, cardId), (current) => [
          ...((current as typeof uploaded | undefined) ?? []),
          ...uploaded,
        ]);
        await invalidateAttachments();
      }}
      onDeleteAttachment={async (id) => {
        if (!cardId) return;
        const attachmentId = Number(id);
        if (!Number.isSafeInteger(attachmentId) || attachmentId <= 0) {
          throw new Error('Invalid attachment id.');
        }
        await taskApi.removeAttachment(attachmentId);
        client.setQueryData(
          taskKeys.attachments(session.scope, boardId, cardId),
          (current: { id: number }[] | undefined) =>
            (current ?? []).filter((file) => file.id !== attachmentId),
        );
        await invalidateAttachments();
      }}
      status={
        <>
          {queries.detail.isPending && (
            <p role="status">{fa ? 'در حال دریافت جزئیات…' : 'Loading task details…'}</p>
          )}
          {queries.detail.error && (
            <p role="alert">
              {queries.detail.error.message}{' '}
              <Button
                onClick={() => {
                  void queries.detail.refetch();
                }}
              >
                {fa ? 'تلاش دوباره' : 'Retry task details'}
              </Button>
            </p>
          )}
          {queries.comments.isPending && ready && (
            <p role="status">{fa ? 'در حال دریافت نظرها…' : 'Loading comments…'}</p>
          )}
          {queries.comments.error && ready && (
            <p role="alert">
              {queries.comments.error.message}{' '}
              <Button
                onClick={() => {
                  void queries.comments.refetch();
                }}
              >
                {fa ? 'تلاش دوباره' : 'Retry comments'}
              </Button>
            </p>
          )}
          {queries.attachments.error && ready && (
            <p role="alert">
              {queries.attachments.error.message}{' '}
              <Button
                onClick={() => {
                  void queries.attachments.refetch();
                }}
              >
                {fa ? 'تلاش دوباره' : 'Retry attachments'}
              </Button>
            </p>
          )}
        </>
      }
    />
  );
}
