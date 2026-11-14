// Narrow public boundary used by home and app composition.
export {
  useDashboard,
  useWorkspaces,
  useCreateWorkspace,
  useCreateBoard,
} from './hooks/useCatalog';
export type { Workspace } from './api/catalog-api';
export { CatalogState } from './components/CatalogState';
export { FavoritesNotice } from './components/FavoriteButton';
