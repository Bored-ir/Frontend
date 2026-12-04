import { pointerIntersection } from '@dnd-kit/collision';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useDroppable, useDragOperation } from '@dnd-kit/react';
import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import { Button } from '../../../shared/ui/primitives/Button';
import { GripIcon } from '../../../shared/ui/primitives/icons';
import { useBoardDragHandle } from '../hooks/board-drag-focus';
import { useBoardMedia } from '../hooks/useBoardMedia';
import type { BoardColumn, BoardLocale } from '../types/board-types';

type ColumnProps = {
  column: BoardColumn;
  disabled?: boolean;
  taskDropDisabled?: boolean;
  index: number;
  count: number;
  active: boolean;
  locale: BoardLocale;
};

export function BoardStatusTab({
  column,
  disabled = false,
  taskDropDisabled = disabled,
  index,
  count,
  active,
  revealForSearch,
  locale,
  onSelect,
}: ColumnProps & { revealForSearch: string | undefined; onSelect: () => void }) {
  const mobile = useBoardMedia('(max-width: 767px)');
  const { source } = useDragOperation();
  const { ref, handleRef, isDragSource, isDropTarget } = useSortable({
    collisionDetector: pointerIntersection,
    id: `tab:${column.id}`,
    index,
    type: 'column',
    accept: 'column',
    group: 'columns',
    data: { columnId: column.id, title: locale === 'fa' ? column.persian : column.name },
    plugins: [SortableKeyboardPlugin],
    disabled: {
      draggable: disabled || !mobile,
      droppable: disabled || !mobile || source?.id === `tab:${column.id}`,
    },
  });
  const { ref: dropRef, isDropTarget: listDropTarget } = useDroppable({
    collisionDetector: pointerIntersection,
    id: `tab-list:${column.id}`,
    type: 'task-list',
    accept: 'task',
    disabled: taskDropDisabled || !mobile,
    data: { columnId: column.id, count },
  });
  const registeredHandle = useBoardDragHandle(`tab:${column.id}`, handleRef);
  const name = locale === 'fa' ? column.persian : column.name;
  const tabRef = useRef<HTMLDivElement>(null);
  const registerTab = useCallback(
    (element: HTMLDivElement | null) => {
      tabRef.current = element;
      ref(element);
    },
    [ref],
  );
  useEffect(() => {
    const tab = tabRef.current;
    const strip = tab?.parentElement;
    if (!mobile || !revealForSearch || !tab || !strip) return;
    const tabBounds = tab.getBoundingClientRect();
    const stripBounds = strip.getBoundingClientRect();
    const offset =
      Math.min(0, tabBounds.left - stripBounds.left) ||
      Math.max(0, tabBounds.right - stripBounds.right);
    // Scroll the strip without moving the page or taking focus from search.
    if (offset) strip.scrollBy({ left: offset, behavior: 'instant' });
  }, [mobile, revealForSearch]);

  return (
    <div
      ref={registerTab}
      className="sprint-status-tab"
      data-status-id={column.id}
      data-drag-source={isDragSource}
      data-drop-target={isDropTarget || listDropTarget}
    >
      <div ref={dropRef}>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={active}
          aria-controls={`column-${column.id}`}
          title={name}
          onClick={onSelect}
        >
          <span className={`sprint-status-dot tone-${column.tone}`} />
          <span className="sprint-status-label">{name}</span>
          <span>{count}</span>
        </Button>
      </div>
      <Button
        ref={registeredHandle}
        disabled={disabled}
        variant="ghost"
        size="icon"
        className="sprint-drag-handle"
        aria-label={`${locale === 'fa' ? 'جابه‌جایی فهرست' : 'Drag list'}: ${name}`}
      >
        <GripIcon />
      </Button>
    </div>
  );
}

export function BoardColumnSlot({
  column,
  disabled = false,
  taskDropDisabled = disabled,
  index,
  count,
  active,
  locale,
  children,
}: ColumnProps & { children: (handle: ReactNode) => ReactNode }) {
  const mobile = useBoardMedia('(max-width: 767px)');
  const { source } = useDragOperation();
  const reduced = useBoardMedia('(prefers-reduced-motion: reduce)');
  const { ref, handleRef, isDragSource, isDropTarget } = useSortable({
    collisionDetector: pointerIntersection,
    id: `column:${column.id}`,
    index,
    type: 'column',
    accept: 'column',
    group: 'columns',
    data: { columnId: column.id, title: locale === 'fa' ? column.persian : column.name },
    plugins: [SortableKeyboardPlugin],
    disabled: {
      draggable: disabled || mobile,
      droppable: disabled || mobile || source?.id === `column:${column.id}`,
    },
    transition: reduced ? null : { duration: 180 },
  });
  const { ref: dropRef, isDropTarget: listDropTarget } = useDroppable({
    collisionDetector: pointerIntersection,
    id: `list:${column.id}`,
    type: 'task-list',
    accept: 'task',
    collisionPriority: -1,
    data: { columnId: column.id, count },
    disabled: taskDropDisabled || (mobile && !active),
  });
  const registeredHandle = useBoardDragHandle(`column:${column.id}`, handleRef);
  const name = locale === 'fa' ? column.persian : column.name;
  return (
    <div
      ref={ref}
      id={`column-${column.id}`}
      className="sprint-column-slot"
      data-column-id={column.id}
      data-mobile-active={active}
      data-drag-source={isDragSource}
      data-drop-target={isDropTarget}
      data-drop-after={source && isSortable(source) && source.index < index}
    >
      <div ref={dropRef} className="sprint-list-dropzone" data-drop-target={listDropTarget}>
        {children(
          <Button
            ref={registeredHandle}
            disabled={disabled}
            variant="ghost"
            size="icon"
            className="sprint-drag-handle sprint-column-handle sprint-column-action"
            aria-label={`${locale === 'fa' ? 'جابه‌جایی فهرست' : 'Drag list'}: ${name}`}
          >
            <GripIcon />
          </Button>,
        )}
      </div>
    </div>
  );
}

export function BoardTaskSlot({
  id,
  taskKey,
  title,
  columnId,
  index,
  locale,
  disabled,
  children,
}: {
  id: string;
  taskKey: string;
  title: string;
  columnId: string;
  index: number;
  locale: BoardLocale;
  disabled: boolean;
  children: ReactNode;
}) {
  const { source } = useDragOperation();
  const reduced = useBoardMedia('(prefers-reduced-motion: reduce)');
  const { ref, handleRef, isDragSource, isDropTarget } = useSortable({
    collisionDetector: pointerIntersection,
    id: `task:${id}`,
    index,
    group: columnId,
    type: 'task',
    accept: 'task',
    plugins: [SortableKeyboardPlugin],
    disabled: { draggable: disabled, droppable: disabled || source?.id === `task:${id}` },
    data: { taskId: id, taskKey, title },
    transition: reduced ? null : { duration: 180 },
  });
  const registeredHandle = useBoardDragHandle(`task:${id}`, handleRef);
  return (
    <div
      ref={ref}
      className="sprint-sortable-task"
      data-task-id={id}
      data-drag-source={isDragSource}
      data-drop-target={isDropTarget}
      data-drop-after={
        source && isSortable(source) && source.group === columnId && source.index < index
      }
    >
      {children}
      <Button
        ref={registeredHandle}
        disabled={disabled}
        variant="ghost"
        size="icon"
        className="sprint-drag-handle sprint-card-handle"
        aria-label={`${locale === 'fa' ? 'جابه‌جایی وظیفه' : 'Drag task'}: ${taskKey}`}
      >
        <GripIcon />
      </Button>
    </div>
  );
}
