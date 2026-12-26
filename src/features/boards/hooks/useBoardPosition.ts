import { useLayoutEffect, useRef, type RefObject } from 'react';

type View = {
  activeColumn: string;
  search: string;
  searchOpen: boolean;
};
export type BoardPosition = View & { windowY: number; offsets: Map<string, [number, number]> };

function scrollers(content: HTMLElement) {
  const nodes = new Map<string, HTMLElement>([['content', content]]);
  const workspace = content.closest<HTMLElement>('.sprint-board-workspace');
  if (workspace) nodes.set('workspace', workspace);
  const tabs = content.querySelector<HTMLElement>('.sprint-status-navigation');
  if (tabs) nodes.set('tabs', tabs);
  const lists = content.querySelector<HTMLElement>('.sprint-columns');
  if (lists) nodes.set('lists', lists);
  content.querySelectorAll<HTMLElement>('[data-column-id]').forEach((slot) => {
    for (const selector of ['.sprint-column', '.sprint-column-body']) {
      const node = slot.querySelector<HTMLElement>(selector);
      if (node) nodes.set(selector + slot.dataset.columnId, node);
    }
  });
  return nodes;
}

export function useBoardPosition(
  ref: RefObject<HTMLElement | null>,
  position: BoardPosition | undefined,
  save: (next: BoardPosition) => void,
  view: View,
  ready: boolean,
) {
  const latest = useRef(view);
  const restored = useRef(false);
  useLayoutEffect(() => {
    latest.current = view;
  });
  useLayoutEffect(() => {
    const content = ref.current;
    if (!content || !position || !ready || restored.current) return;
    restored.current = true;
    for (const [id, node] of scrollers(content)) {
      const offset = position.offsets.get(id);
      if (offset) {
        node.scrollLeft = offset[0];
        node.scrollTop = offset[1];
      }
    }
    window.scrollTo({ top: position.windowY, behavior: 'instant' });
  }, [position, ref, ready]);

  // Layout cleanup still has the outgoing DOM. Never store task details or card data.
  useLayoutEffect(() => {
    const content = ref.current;
    if (!content) return;
    return () => {
      const offsets = new Map<string, [number, number]>();
      for (const [id, node] of scrollers(content))
        offsets.set(id, [node.scrollLeft, node.scrollTop]);
      save({ ...latest.current, windowY: window.scrollY, offsets });
    };
  }, [ref, save]);
}
