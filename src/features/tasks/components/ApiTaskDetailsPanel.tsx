import { useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../shared/ui/primitives/Button';
import { useApiSession, useSession } from '../../../shared/api/session';
import { taskApi } from '../api/task-api';
import type { TaskAttachmentDto } from '../api/task-schemas';
import {
  mapTaskAttachment,
  mapTaskComment,
  mapTaskDetail,
  mapTaskLabel,
} from '../api/task-adapters';
import { asCardTask } from '../lib/card-defaults';
import { labelColorToHex } from '../lib/label-colors';
import { taskKeys, useTaskDetails, useTaskLabels } from '../hooks/useTaskApi';
import { TaskDetailsPanel, type TaskDetailsPanelProps } from './TaskDetailsPanel';
import type { TaskChecklistAction } from '../types/task-types';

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
  const detail = queries.detail.data;
  const detailTask =
    props.task && detail && !denied
      ? mapTaskDetail(
          queries.checklists.data === undefined
            ? detail
            : { ...detail, checklists: queries.checklists.data },
          props.task,
        )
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
  const boardLabels = labelsQuery.data?.map(mapTaskLabel) ?? (task ? asCardTask(task).labels : []);
  const attachments = ready
    ? (queries.attachments.data ?? detail?.attachments ?? []).map(mapTaskAttachment)
    : [];

  async function invalidateLabels() {
    await client.invalidateQueries({ queryKey: taskKeys.labels(session.scope, boardId) });
  }

  async function invalidateAttachments() {
    if (!cardId) return;
    await client.invalidateQueries({
      queryKey: taskKeys.attachments(session.scope, boardId, cardId),
    });
  }

  return (
    <TaskDetailsPanel
      {...props}
      task={task}
      people={(ready && queries.detail.data
        ? [
            ...props.people,
            ...queries.detail.data.assignees.map((person) => ({
              id: String(person.id),
              backendId: person.id,
              name: person.display_name,
            })),
          ]
        : props.people
      ).filter(
        (person, index, list) => list.findIndex((entry) => entry.id === person.id) === index,
      )}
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
      canManageChecklists={Boolean(capabilities?.checklistManagement) && ready}
      onChecklistAction={async (action) => {
        if (!task || !ready) throw new Error(fa ? 'کارت آماده نیست.' : 'Task is not ready.');
        await onChecklist(task.id, action);
      }}
      onUploadAttachments={async (files) => {
        if (!cardId) return;
        const uploaded = await taskApi.uploadAttachments(cardId, files);
        client.setQueryData<TaskAttachmentDto[]>(
          taskKeys.attachments(session.scope, boardId, cardId),
          (current) => [...(current ?? detail?.attachments ?? []), ...uploaded],
        );
        await invalidateAttachments();
      }}
      onDeleteAttachment={async (id) => {
        if (!cardId) return;
        const attachmentId = Number(id);
        if (!Number.isSafeInteger(attachmentId) || attachmentId <= 0) {
          throw new Error('Invalid attachment id.');
        }
        await taskApi.removeAttachment(attachmentId);
        client.setQueryData<TaskAttachmentDto[]>(
          taskKeys.attachments(session.scope, boardId, cardId),
          (current) =>
            (current ?? detail?.attachments ?? []).filter((file) => file.id !== attachmentId),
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
          {queries.checklists.error && ready && (
            <p role="alert">
              {queries.checklists.error.message}{' '}
              <Button onClick={() => void queries.checklists.refetch()}>
                {fa ? 'تلاش دوباره' : 'Retry checklists'}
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
