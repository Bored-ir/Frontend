import { useSyncExternalStore } from 'react';

export type Session = {
  revision: number;
  status: 'anonymous' | 'authenticated' | 'expired';
  accountId: string | null;
};
let snapshot: Session = { revision: 0, status: 'anonymous', accountId: null };
let accessToken: string | null = null;
const listeners = new Set<() => void>();

// Identity comes from the JWT issued by a successful login, never from a display name.
function accountIdFromToken(token: string): string | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const value: unknown = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof value !== 'object' || value === null) return null;
    const id = 'user_id' in value ? value.user_id : 'sub' in value ? value.sub : null;
    return (typeof id === 'number' && Number.isSafeInteger(id) && id > 0) ||
      (typeof id === 'string' &&
        /^\d+$/.test(id) &&
        Number.isSafeInteger(Number(id)) &&
        Number(id) > 0)
      ? String(id)
      : null;
  } catch {
    return null;
  }
}

/**
 * Access JWT stays in memory. Refresh is HttpOnly-cookie-owned by the API; any legacy
 * `refresh` argument is ignored and never stored in JavaScript.
 */
export function establishSession(tokens: { access: string; refresh?: string }) {
  void tokens.refresh;
  accessToken = tokens.access;
  snapshot = {
    revision: snapshot.revision + 1,
    status: 'authenticated',
    accountId: accountIdFromToken(tokens.access),
  };
  listeners.forEach((listener) => listener());
}
export function clearSession(status: 'anonymous' | 'expired' = 'anonymous') {
  accessToken = null;
  snapshot = { revision: snapshot.revision + 1, status, accountId: null };
  listeners.forEach((listener) => listener());
}
export function updateSessionTokens(tokens: { access: string }, revision: number) {
  if (snapshot.revision !== revision || snapshot.status !== 'authenticated') return false;
  accessToken = tokens.access;
  return true;
}
export const getAccessToken = () => accessToken;
/** @deprecated Refresh is cookie-owned; always null in the browser. Kept for call-site compatibility. */
export const getRefreshToken = () => null;
export const getSession = () => snapshot;
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession);
}
export function privateKey(revision: number) {
  return ['private', revision] as const;
}

// Sprint Board queries share the same account revision and expiry state as the catalog.
export function getSessionSnapshot() {
  return `${snapshot.revision}:${snapshot.status}`;
}
export function isAuthenticationRequired() {
  return snapshot.status !== 'authenticated';
}
export function useApiSession() {
  const session = useSession();
  return {
    scope: `${session.revision}:${session.status}`,
    authenticationRequired: session.status !== 'authenticated',
  };
}
