import { useState, type ReactNode } from 'react';
import { createFavoritesAdapter } from './favorites-adapter';
import { FavoritesContext } from './favorites-context';
export function FavoritesProvider({
  accountId,
  children,
}: {
  accountId: string | null;
  children: ReactNode;
}) {
  const [adapter] = useState(() => createFavoritesAdapter(accountId));
  const [ids, setIds] = useState(adapter.read);
  const [persistent, setPersistent] = useState(adapter.persistent);
  function toggle(id: number) {
    if (!Number.isSafeInteger(id) || id <= 0) return;
    const next = ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
    adapter.write(next);
    setIds(next);
    setPersistent(adapter.persistent);
  }
  return (
    <FavoritesContext.Provider value={{ ids, persistent, toggle }}>
      {children}
    </FavoritesContext.Provider>
  );
}
