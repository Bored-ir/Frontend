import { useIsMutating, useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useLayoutEffect, useRef } from 'react';
import { getSessionSnapshot, useApiSession } from './session';

export type WriteScope = { active: () => boolean; sameSession: () => boolean };

// The caller keys the component by resource scope. A write may finish after navigation,
// but its response must never update the new screen or repopulate another account's cache.
export function useScopedWrite(resource: QueryKey) {
  const { scope } = useApiSession();
  const client = useQueryClient();
  const mutationKey = ['sprint-write', scope, ...resource];
  const matching = { mutationKey, exact: true };
  const inFlight = useIsMutating(matching);
  const mount = useRef<symbol | null>(null);
  useLayoutEffect(() => {
    mount.current = Symbol();
    return () => {
      mount.current = null;
    };
  }, [scope]);

  const lock = useRef(false);
  const mutation = useMutation({
    mutationKey,
    meta: { private: true },
    mutationFn: (operation: () => Promise<unknown>) => operation(),
  });

  async function run<T>(
    operation: () => Promise<T>,
    commit: (result: T, scope: WriteScope) => void | Promise<void>,
    recover?: (error: unknown, scope: WriteScope) => void | Promise<void>,
  ) {
    const started = mount.current;
    const sameSession = () => scope === getSessionSnapshot();
    const active = () => started !== null && mount.current === started && sameSession();
    if (lock.current || !active() || client.isMutating(matching)) return false;
    lock.current = true;
    try {
      await mutation.mutateAsync(async () => {
        let result: T;
        try {
          result = await operation();
        } catch (error) {
          if (sameSession()) await recover?.(error, { active, sameSession });
          throw error;
        }
        if (sameSession()) await commit(result, { active, sameSession });
      });
      return active();
    } catch {
      return false;
    } finally {
      lock.current = false;
    }
  }

  return {
    run,
    busy: mutation.isPending || inFlight > 0,
    saved: mutation.isSuccess,
    error: mutation.error,
    reset: mutation.reset,
  };
}
