import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { DragDropProvider, DragOverlay, type DragEndEvent } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { Accessibility, Feedback, PointerSensor, PointerActivationConstraints } from '@dnd-kit/dom';
import { BoardDragFocusContext } from '../hooks/board-drag-focus';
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
  persistent = false,
  canMoveLists = true,
  canMoveTasks = true,
  locale,
  onMoveColumn,
  onMoveTask,
  onDraggingChange,
}: {
  children: ReactNode;
  persistent?: boolean;
  canMoveLists?: boolean;
  canMoveTasks?: boolean;
  locale: BoardLocale;
  onDraggingChange: (dragging: boolean) => void;
  onMoveColumn: (id: string, index: number) => void | Promise<void>;
  onMoveTask: (id: string, columnId: string, index: number) => void | Promise<void>;
}) {
  const reducedMotion = useBoardMedia('(prefers-reduced-motion: reduce)');
  const [announcement, setAnnouncement] = useState('');
  const [dragging, setDragging] = useState(false);
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const registerHandle = useCallback((id: string, element: HTMLButtonElement | null) => {
    if (element) handles.current.set(id, element);
    else handles.current.delete(id);
  }, []);
  const focusTarget = useRef<string | null>(null);
  const fa = locale === 'fa';
  useLayoutEffect(() => {
    if (!dragging && focusTarget.current) {
      handles.current.get(focusTarget.current)?.focus({ preventScroll: true });
      focusTarget.current = null;
    }
  }, [dragging, handles]);
  async function finish(event: DragEndEvent) {
    setDragging(false);
    onDraggingChange(false);
    const { source, target } = event.operation;
    if (source && event.operation.activatorEvent instanceof KeyboardEvent) {
      focusTarget.current = String(source.id);
    }
    if (event.canceled || !target || !isSortable(source)) {
      setAnnouncement(fa ? 'جابه‌جایی لغو شد.' : 'Move canceled.');
      return;
    }
    if ((source.type === 'column' && !canMoveLists) || (source.type === 'task' && !canMoveTasks)) {
      setAnnouncement(fa ? 'جابه‌جایی مجاز نیست.' : 'Movement is not permitted.');
      return;
    }
    const id = source.type === 'column' ? String(source.data.columnId) : String(source.data.taskId);
    if (source.type === 'column') {
      if (target.type !== 'column' || !isSortable(target)) {
        setAnnouncement(fa ? 'جابه‌جایی لغو شد.' : 'Move canceled.');
        return;
      }
      if (persistent) setAnnouncement(fa ? 'در حال ذخیره…' : 'Saving list position…');
      try {
        await onMoveColumn(id, target.index);
      } catch {
        setAnnouncement(fa ? 'ذخیره انجام نشد.' : 'List position was not saved.');
        return;
      }
    }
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
      try {
        await onMoveTask(id, columnId, index);
      } catch {
        setAnnouncement(fa ? 'ذخیره انجام نشد.' : 'Card position was not saved.');
        return;
      }
    }
    setAnnouncement(
      persistent
        ? fa
          ? 'موقعیت فهرست با سرور هماهنگ شد.'
          : 'Position reconciled with the server.'
        : fa
          ? 'ترتیب در این جلسه ذخیره شد.'
          : 'Arrangement saved for this session.',
    );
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
        onDraggingChange(true);
        setAnnouncement(fa ? 'جابه‌جایی آغاز شد.' : 'Move started.');
      }}
      onDragEnd={finish}
    >
      <BoardDragFocusContext.Provider value={registerHandle}>
        <div className="sprint-drag-workspace" data-dragging={dragging}>
          {children}
        </div>
      </BoardDragFocusContext.Provider>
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
