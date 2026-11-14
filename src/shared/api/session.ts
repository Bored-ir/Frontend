import { useSyncExternalStore } from 'react';

export type Session = {
  revision: number;
  status: 'anonymous' | 'authenticated' | 'expired';
  accountId: string | null;
};
let snapshot: Session = { revision: 0, status: 'anonymous', accountId: null };
let accessToken: string | null = null;
let refreshToken: string | null = null;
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
export function establishSession(tokens: { access: string; refresh: string }) {
  accessToken = tokens.access;
  refreshToken = tokens.refresh;
  snapshot = {
    revision: snapshot.revision + 1,
    status: 'authenticated',
    accountId: accountIdFromToken(tokens.access),
  };
  listeners.forEach((listener) => listener());
}
export function clearSession(status: 'anonymous' | 'expired' = 'anonymous') {
  accessToken = refreshToken = null;
  snapshot = { revision: snapshot.revision + 1, status, accountId: null };
  listeners.forEach((listener) => listener());
}
export function updateSessionTokens(
  tokens: { access: string; refresh?: string | undefined },
  revision: number,
) {
  if (snapshot.revision !== revision || snapshot.status !== 'authenticated') return false;
  accessToken = tokens.access;
  if (tokens.refresh) refreshToken = tokens.refresh;
  return true;
}
export const getAccessToken = () => accessToken;
export const getRefreshToken = () => refreshToken;
export const getSession = () => snapshot;
export type TokenProvider = () => string | null | Promise<string | null>;
let tokenProvider: TokenProvider = () => null;
let revision = 0;
let authenticationRequired = false;
const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((listener) => listener());
}

/** Replace after login/logout/account changes. Tokens stay in caller-owned memory. */
export function setTokenProvider(provider: TokenProvider = () => null) {
  tokenProvider = provider;
  revision += 1;
  authenticationRequired = false;
  emit();
}
export function getAccessToken() {
  return tokenProvider();
}
export function requireAuthentication() {
  if (authenticationRequired) return;
  authenticationRequired = true;
  revision += 1;
  emit();
}
export function getSessionSnapshot() {
  return `${revision}:${authenticationRequired}`;
}
export function isAuthenticationRequired() {
  return authenticationRequired;
}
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
export function useApiSession() {
  const scope = useSyncExternalStore(subscribeSession, getSessionSnapshot);
  return { scope, authenticationRequired: isAuthenticationRequired() };
}
