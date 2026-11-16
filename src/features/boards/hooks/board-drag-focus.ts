import { createContext, useCallback, useContext } from 'react';

type RegisterHandle = (id: string, element: HTMLButtonElement | null) => void;
export const BoardDragFocusContext = createContext<RegisterHandle | null>(null);

export function useBoardDragHandle(id: string, attach: (element: Element | null) => void) {
  const register = useContext(BoardDragFocusContext);
  if (!register) throw new Error('Board drag handles require BoardDragProvider.');
  return useCallback(
    (element: HTMLButtonElement | null) => {
      attach(element);
      register(id, element);
    },
    [attach, register, id],
  );
}
