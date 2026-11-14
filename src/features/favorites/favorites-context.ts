import { createContext, useContext } from 'react';
export const FavoritesContext = createContext<{
  ids: number[];
  persistent: boolean;
  toggle: (id: number) => void;
} | null>(null);
export function useFavorites() {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error('FavoritesProvider is required.');
  return value;
}
