import { useRef, useState } from 'react';

import type { Language } from '../../../shared/config/locale';
import { CalendarIcon, CheckIcon, SprintIcon } from '../../../shared/ui/primitives/icons';
import { SprintTaskCard } from '../../boards/components/SprintTaskCard';
import { categoryClass } from '../../boards/lib/board-copy';
import { taskPriorityConfig } from '../../../shared/lib/task-priority';
import { formatTaskCardDate, formatTaskKey } from '../../tasks/public-api';
import { TaskDetailsPanel } from '../../tasks/components/TaskDetailsPanel';
import { createAttachmentFromFile } from '../../tasks/lib/create-attachment';
import type { CardAttachment, TaskLabelColor } from '../../tasks/lib/card-defaults';
import { labelColorStyles } from '../../tasks/lib/label-colors';
import { useLandingDemoSprintBoard } from '../hooks/useLandingDemoSprintBoard';
import { landingCopy } from '../landing-copy';
import { createLandingTaskPreviewFixture } from '../landing-task-fixture';
import '../../../app/styles/sprint-board.css';
import '../../boards/components/sprint-task-card.css';

export function LandingTaskShowcase({ language }: { language: Language }) {
  const copy = landingCopy(language);
  const board = useLandingDemoSprintBoard(createLandingTaskPreviewFixture);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attachmentsByTask, setAttachmentsByTask] = useState<Record<string, CardAttachment[]>>({});
  const openers = useRef(new Map<string, HTMLButtonElement>());
  const selectedTask = board.data.tasks.find((task) => task.id === selectedId) ?? null;
  const columnOptions = board.columns.map((column) => ({
    id: column.id,
    name: language === 'fa' ? column.persian : column.name,
  }));

  return (
    <figure className="landing-showcase" aria-label={copy.tasksPreviewLabel}>
      <div className="landing-showcase-stage landing-task-stage">
        <div className="landing-task-list">
          {board.data.tasks.map((task) => {
            const column = board.columns.find((item) => item.id === task.columnId);
            const assignees = board.data.people.filter((person) =>
              (task.assigneeIds ?? [task.assigneeId]).includes(person.id),
            );
            const checked = task.checklist.filter((item) => item.completed).length;
            const taskKey = formatTaskKey(task.cardNumber ?? task.backendId);
            return (
              <SprintTaskCard
                heading="h3"
                key={task.id}
                openRef={(element) => {
                  if (element) openers.current.set(task.id, element);
                  else openers.current.delete(task.id);
                }}
                title={task.title}
                taskId={taskKey}
                selected={selectedId === task.id}
                onOpen={() => setSelectedId(task.id)}
                completed={task.isCompleted ?? column?.completion === 'complete'}
                completionLabel={
                  language === 'fa' ? `تکمیل وظیفهٔ ${task.title}` : `Completed: ${task.title}`
                }
                completionPending={false}
                onCompletedChange={(completed) => {
                  void board.completeTask(task.id, completed);
                }}
                priority={{
                  value: task.priority,
                  label: taskPriorityConfig[task.priority][language],
                }}
                tags={
                  task.labels?.length
                    ? task.labels.map((label) => ({
                        label: label.name,
                        color:
                          label.color && label.color in labelColorStyles
                            ? (label.color as TaskLabelColor)
                            : ('blue' as const),
                      }))
                    : task.category
                      ? [{ label: task.category, className: categoryClass(task.category) }]
                      : []
                }
                people={assignees.map((person) => ({ name: person.name }))}
                {...(task.comments.length ? { commentCount: task.comments.length } : {})}
                {...(task.checklist.length
                  ? {
                      progress: {
                        value: checked,
                        max: task.checklist.length,
                        label: `${task.title} checklist`,
                      },
                    }
                  : {})}
                metadata={
                  <>
                    {task.points !== null && (
                      <span aria-label={`${task.points} points`}>
                        <SprintIcon />
                        {task.points}
                      </span>
                    )}
                    {task.checklist.length > 0 && (
                      <span aria-label={`${checked} of ${task.checklist.length} subtasks complete`}>
                        <CheckIcon />
                        {checked}/{task.checklist.length}
                      </span>
                    )}
                    {task.dueDate && (
                      <span aria-label={`Due ${task.dueDate}`}>
                        <CalendarIcon />
                        <bdi>
                          {formatTaskCardDate(task.dueDate, language === 'fa' ? 'fa-IR' : 'en-US')}
                        </bdi>
                      </span>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      </div>
      <TaskDetailsPanel
        task={selectedTask}
        open={Boolean(selectedTask)}
        columns={columnOptions}
        people={board.data.people}
        locale={language}
        attachments={selectedId ? (attachmentsByTask[selectedId] ?? []) : []}
        onClose={() => setSelectedId(null)}
        getReturnFocus={() => (selectedId ? openers.current.get(selectedId) : undefined)}
        onUpdate={(id, changes) => {
          board.updateTask(id, changes);
        }}
        onUploadAttachments={(files) => {
          if (!selectedId) return;
          const created = files.map((file) => createAttachmentFromFile(file));
          setAttachmentsByTask((current) => ({
            ...current,
            [selectedId]: [...(current[selectedId] ?? []), ...created],
          }));
        }}
        onDeleteAttachment={(id) => {
          if (!selectedId) return;
          setAttachmentsByTask((current) => ({
            ...current,
            [selectedId]: (current[selectedId] ?? []).filter((item) => item.id !== id),
          }));
        }}
        onComment={board.addComment}
        canComment
        canToggleChecklist
        canManageChecklists
        onComplete={board.completeTask}
        onDuplicate={() => undefined}
        sprintNumber={board.data.sprintNumber}
      />
    </figure>
  );
}
