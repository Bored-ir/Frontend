import { navigate, useLocation } from '../../../shared/hooks/usePathname';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue';
export function useDirectoryFilters() {
  const location = useLocation();
  const params = new URLSearchParams(location.split('?')[1]);
  const search = params.get('search') ?? '';
  const debounced = useDebouncedValue(search.trim());
  const sort: 'recent' | 'most_board' =
    params.get('sort') === 'most_board' ? 'most_board' : 'recent';
  const access: 'all' | 'manageable' = params.get('access') === 'manageable' ? 'manageable' : 'all';
  const view: 'grid' | 'list' = params.get('view') === 'list' ? 'list' : 'grid';
  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    navigate(`${window.location.pathname}${next.size ? `?${next}` : ''}`, {
      replace: key === 'search',
    });
  }
  return {
    search,
    debounced,
    sort,
    access,
    view,
    setFilter,
    searching: search.trim() !== debounced,
  };
}
