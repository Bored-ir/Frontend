import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { DragDropProvider, DragOverlay, type DragEndEvent } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { Accessibility, Feedback, PointerSensor, PointerActivationConstraints } from '@dnd-kit/dom';
import { useBoardMedia } from '../hooks/useBoardMedia';
import type { BoardLocale } from '../types/board-types';

const pointer = PointerSensor.configure({
  activationConstraints(event) {
    return event.pointerType === 'touch'
      ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
      : [new PointerActivationConstraints.Distance({ value: 6 })];
  },
});

export function BoardDragProvider({
  children,
  locale,
  onMoveColumn,
  onMoveTask,
}: {
  children: ReactNode;
  locale: BoardLocale;
  onMoveColumn: (id: string, index: number) => void;
  onMoveTask: (id: string, columnId: string, index: number) => void;
}) {
  const reducedMotion = useBoardMedia('(prefers-reduced-motion: reduce)');
  const [announcement, setAnnouncement] = useState('');
  const [dragging, setDragging] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const focusTarget = useRef<string | null>(null);
  const fa = locale === 'fa';
  useLayoutEffect(() => {
    if (!dragging && focusTarget.current) {
      workspaceRef.current
        ?.querySelector<HTMLButtonElement>(focusTarget.current)
        ?.focus({ preventScroll: true });
      focusTarget.current = null;
    }
  }, [dragging]);
  function finish(event: DragEndEvent) {
    setDragging(false);
    const { source, target } = event.operation;
    if (source && event.operation.activatorEvent instanceof KeyboardEvent) {
      focusTarget.current =
        source.type === 'task'
          ? `[data-task-id="${CSS.escape(String(source.id))}"] .sprint-card-handle`
          : `[data-column-id="${CSS.escape(String(source.data.columnId))}"] .sprint-column-handle`;
      if (String(source.id).startsWith('tab:'))
        focusTarget.current = `[data-status-id="${CSS.escape(String(source.data.columnId))}"] .sprint-drag-handle`;
    }
    if (event.canceled || !target || !isSortable(source)) {
      setAnnouncement(fa ? 'جابه‌جایی لغو شد.' : 'Move canceled.');
      return;
    }
    const id = source.type === 'column' ? String(source.data.columnId) : String(source.id);
    if (source.type === 'column' && isSortable(target)) onMoveColumn(id, target.index);
    if (source.type === 'task') {
      const columnId =
        target.type === 'task-list'
          ? String(target.data.columnId)
          : isSortable(target)
            ? target.group
            : undefined;
      if (typeof columnId !== 'string') return;
      const index =
        target.type === 'task-list'
          ? Number(target.data.count)
          : isSortable(target)
            ? target.index
            : 0;
      onMoveTask(id, columnId, index);
    }
    setAnnouncement(fa ? 'ترتیب در این جلسه ذخیره شد.' : 'Arrangement saved for this session.');
  }
  return (
    <DragDropProvider
      sensors={(defaults) => [...defaults.filter((sensor) => sensor !== PointerSensor), pointer]}
      plugins={(defaults) => [
        ...defaults.filter((plugin) => plugin !== Feedback && plugin !== Accessibility),
        Feedback.configure({
          feedback: 'clone',
          dropAnimation: reducedMotion ? null : { duration: 180 },
          keyboardTransition: reducedMotion ? null : { duration: 150 },
        }),
        Accessibility.configure({
          screenReaderInstructions: {
            draggable: fa
              ? 'برای برداشتن فاصله یا ورود، برای جابه‌جایی کلیدهای جهت، برای رها کردن فاصله و برای لغو گریز را فشار دهید.'
              : 'Press Space or Enter to pick up. Use arrow keys to move, Space to drop and Escape to cancel.',
          },
        }),
      ]}
      onDragStart={() => {
        setDragging(true);
        setAnnouncement(fa ? 'جابه‌جایی آغاز شد.' : 'Move started.');
      }}
      onDragEnd={finish}
    >
      <div ref={workspaceRef} className="sprint-drag-workspace" data-dragging={dragging}>
        {children}
      </div>
      <DragOverlay
        className="sprint-drag-preview"
        dropAnimation={reducedMotion ? null : { duration: 180 }}
      >
        {(source) => (
          <div aria-hidden="true">
            <small>
              {source.type === 'task' ? String(source.data.taskKey) : fa ? 'فهرست' : 'List'}
            </small>
            <strong>{String(source.data.title)}</strong>
          </div>
        )}
      </DragOverlay>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </DragDropProvider>
  );
}
