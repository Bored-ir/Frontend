import { useSyncExternalStore } from 'react';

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
export function useApiSession() {
  const scope = useSyncExternalStore(subscribeSession, getSessionSnapshot);
  return { scope, authenticationRequired: isAuthenticationRequired() };
}
