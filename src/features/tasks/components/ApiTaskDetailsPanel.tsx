import { useState } from 'react';
import { useSession } from '../../../shared/api/session';
import { Button } from '../../../shared/ui/primitives/Button';
import { useTaskDetails } from '../hooks/useTaskApi';
import { mapTaskDetail, mapTaskComment } from '../api/task-adapters';
import { TaskDetailsPanel, type TaskDetailsPanelProps } from './TaskDetailsPanel';
import { ApiTaskChecklist } from './ApiTaskChecklist';
import { TaskActivity } from './TaskActivity';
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
  mutationPending?: boolean;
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
  const session = useSession();
  const queries = useTaskDetails(boardId, props.open && props.task ? props.task.backendId : null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const fa = props.locale === 'fa';
  const denied =
    queries.detail.error &&
    'status' in queries.detail.error &&
    [403, 404].includes(Number(queries.detail.error.status));
  const task =
    props.task && queries.detail.data && !denied
      ? mapTaskDetail(queries.detail.data, props.task)
      : props.task;
  const ready = Boolean(queries.detail.data) && !denied;
  return (
    <TaskDetailsPanel
      {...props}
      task={task}
      people={
        queries.detail.data?.assignees.map((person) => ({
          id: String(person.id),
          backendId: person.id,
          name: person.display_name,
        })) ?? props.people
      }
      readOnly={props.readOnly || !ready}
      checklist={
        task &&
        ready && (
          <ApiTaskChecklist
            key={`checklist:${task.id}`}
            task={task}
            locale={props.locale}
            canManage={Boolean(capabilities?.checklistManagement) && !mutationPending}
            canToggle={Boolean(capabilities?.checklistToggle) && !mutationPending}
            onChange={(action) => onChecklist(task.id, action)}
          />
        )
      }
      resources={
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
          {queries.comments.isPending && (
            <p role="status">{fa ? 'در حال دریافت نظرها…' : 'Loading comments…'}</p>
          )}
          {queries.comments.error && (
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
          {task && queries.comments.data && !queries.comments.error && ready && (
            <TaskActivity
              key={`activity:${task.id}`}
              surface="glass"
              task={{ ...task, comments: queries.comments.data.map(mapTaskComment) }}
              locale={props.locale}
              canComment={Boolean(capabilities?.comments) && !mutationPending}
              canModerate={Boolean(capabilities?.commentModeration) && !mutationPending}
              accountId={session.accountId}
              onComment={props.onComment}
              onEditComment={onEditComment}
              onDeleteComment={onDeleteComment}
              draft={drafts[task.id] ?? ''}
              onDraftChange={(value) =>
                setDrafts((previous) => ({ ...previous, [task.id]: value }))
              }
            />
          )}
        </>
      }
    />
  );
}
