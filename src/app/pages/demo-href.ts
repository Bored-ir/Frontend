const demoQueryKeys = ['lang', 'theme'] as const;

function copyDemoParams(source: URLSearchParams) {
  const next = new URLSearchParams();
  next.set('mode', 'demo');
  for (const key of demoQueryKeys) {
    const value = source.get(key);
    if (value) next.set(key, value);
  }
  return next;
}

export function isDemoLocation(location: string) {
  return new URL(location, window.location.origin).searchParams.get('mode') === 'demo';
}

export function demoCatalogHref(path: string, location: string) {
  const current = new URL(location, window.location.origin);
  return `${path}?${copyDemoParams(current.searchParams)}`;
}

export function demoSprintHref(location: string, view?: 'logs' | 'burndown' | 'retrospective') {
  const current = new URL(location, window.location.origin);
  const next = new URLSearchParams(current.searchParams);
  next.set('mode', 'demo');
  if (view) next.set('view', view);
  else next.delete('view');
  return `/sprint-board?${next}`;
}
