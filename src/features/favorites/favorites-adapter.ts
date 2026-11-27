export type FavoritesAdapter = {
  read: () => number[];
  write: (ids: number[]) => void;
  persistent: boolean;
};
export function parseFavoriteIds(raw: string | null): number[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0,
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}
export function createFavoritesAdapter(accountId: string | null): FavoritesAdapter {
  let memory: number[] = [];
  const key = accountId ? `karboard:favorites:v1:${accountId}` : null;
  let persistent = false;
  try {
    if (key) {
      memory = parseFavoriteIds(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify(memory));
      persistent = true;
    }
  } catch {
    /* Restricted storage keeps this preference in session memory. */
  }
  return {
    get persistent() {
      return persistent;
    },
    read: () => [...memory],
    write(ids) {
      memory = parseFavoriteIds(JSON.stringify(ids));
      if (key && persistent) {
        try {
          localStorage.setItem(key, JSON.stringify(memory));
        } catch {
          persistent = false;
        }
      }
    },
  };
}
