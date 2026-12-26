import { useSyncExternalStore } from 'react';

export function navigate(to: string, options: { replace?: boolean } = {}) {
  if (!to.startsWith('/') || to.startsWith('//') || /[\\\r\n\t]/.test(to)) return;
  if (window.location.href === new URL(to, window.location.origin).href) return;
  window.history[options.replace ? 'replaceState' : 'pushState']({}, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}
export function useLocation() {
  return useSyncExternalStore(subscribe, () => window.location.pathname + window.location.search);
}
export function usePathname() {
  return useLocation().split('?')[0] ?? '/';
}
export function parseEntityId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
export const sprintPages = [
  'board',
  'info',
  'retrospective',
  'burndown',
  'logs',
  'csv-to-card',
] as const;
export type SprintPage = (typeof sprintPages)[number];

export function parseSprintWorkspacePath(pathname: string) {
  const match = /^\/boards\/([^/]+)(?:\/(info|retrospective|burndown|logs|csv-to-card))?\/?$/.exec(
    pathname,
  );
  const boardId = parseEntityId(match?.[1]);
  const page = sprintPages.find((entry) => entry === match?.[2]) ?? 'board';
  return boardId === null ? null : { boardId, page };
}

export function sprintWorkspaceHref(boardId: number, page: SprintPage, search: string) {
  return `/boards/${boardId}${page === 'board' ? '' : `/${page}`}${search}`;
}

// Backend secrets.token_urlsafe(32) produces 43 unpadded base64url characters.
export function invitationToken(path: string) {
  return /^\/invite\/([A-Za-z0-9_-]{43})$/.exec(path)?.[1] ?? null;
}

// Fragments survive reloads without sending the return path to the auth page server.
export function authHref(
  path: '/login' | '/signup' | '/reset-password',
  destination = loginDestination(),
) {
  return invitationToken(destination)
    ? path + '#returnTo=' + encodeURIComponent(destination)
    : path;
}

export function loginDestination() {
  const fragment = new URLSearchParams(window.location.hash.slice(1)).get('returnTo');
  const value = fragment ?? new URLSearchParams(window.location.search).get('returnTo');
  if (value && invitationToken(value)) return value;
  if (fragment !== null || value?.startsWith('/invite/')) return '/home';
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\r\n\t#]/.test(value))
    return '/home';
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin || url.pathname !== value.split('?')[0]) return '/home';
  const staticRoute = [
    '/home',
    '/workspaces',
    '/boards',
    '/boards/starred',
    '/sprint-board',
    '/notifications',
  ].includes(url.pathname);
  const workspace = /^\/workspaces\/([^/]+)\/?$/.exec(url.pathname);
  return staticRoute || parseSprintWorkspacePath(url.pathname) || parseEntityId(workspace?.[1])
    ? value
    : '/home';
}
