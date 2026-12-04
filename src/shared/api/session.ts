import { useSyncExternalStore } from 'react';

export type Session = {
  revision: number;
  status: 'restoring' | 'anonymous' | 'authenticated' | 'expired' | 'signing-out';
  accountId: string | null;
};
let snapshot: Session = { revision: 0, status: 'restoring', accountId: null };
let accessToken: string | null = null;
const listeners = new Set<() => void>();

// Identity comes from the access JWT issued by the server.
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
function setSession(status: Session['status'], access: string | null, revision: number) {
  accessToken = access;
  snapshot = { revision, status, accountId: access ? accountIdFromToken(access) : null };
  listeners.forEach((listener) => listener());
}
export function establishSession(access: string) {
  setSession('authenticated', access, snapshot.revision + 1);
}
export function clearSession(status: 'anonymous' | 'expired' = 'anonymous') {
  setSession(status, null, snapshot.revision + 1);
}
export function completeSessionRestore(access: string | null, revision: number) {
  if (snapshot.revision !== revision || snapshot.status !== 'restoring') return;
  setSession(access ? 'authenticated' : 'anonymous', access, revision);
}
export function beginSignOut() {
  const revision = snapshot.revision + 1;
  setSession('signing-out', null, revision);
  return revision;
}
export function completeSignOut(revision: number) {
  if (snapshot.revision !== revision || snapshot.status !== 'signing-out') return;
  setSession('anonymous', null, revision);
}
export function updateAccessToken(access: string, revision: number) {
  if (snapshot.revision !== revision || snapshot.status !== 'authenticated') return false;
  accessToken = access;
  return true;
}
export const getAccessToken = () => accessToken;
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
