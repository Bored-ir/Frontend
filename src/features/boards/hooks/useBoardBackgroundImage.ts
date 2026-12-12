import { useCallback, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApiSession } from '../../../shared/api/session';
import { boardApi } from '../api/board-api';
import { boardKeys } from './useBoardQueries';

const blobUrls = new WeakMap<Blob, { url: string; listeners: Set<() => void> }>();

function subscribeToBlobUrl(blob: Blob, listener: () => void) {
  let store = blobUrls.get(blob);
  if (!store) {
    store = { url: URL.createObjectURL(blob), listeners: new Set() };
    blobUrls.set(blob, store);
  }
  store.listeners.add(listener);
  return () => {
    store?.listeners.delete(listener);
    if (store && store.listeners.size === 0) {
      URL.revokeObjectURL(store.url);
      blobUrls.delete(blob);
    }
  };
}

function getBlobUrl(blob: Blob) {
  const store = blobUrls.get(blob);
  if (store) return store.url;
  const url = URL.createObjectURL(blob);
  blobUrls.set(blob, { url, listeners: new Set() });
  return url;
}

/** Loads the authenticated custom board background as a blob URL for CSS/img use. */
export function useBoardBackgroundImage(boardId: number, backgroundImageUrl: string | null) {
  const session = useApiSession();
  const enabled = !session.authenticationRequired && Boolean(backgroundImageUrl);
  const query = useQuery({
    queryKey: [...boardKeys.detail(session.scope, boardId), 'background-blob', backgroundImageUrl],
    queryFn: ({ signal }) => boardApi.backgroundBlob(boardId, signal),
    enabled,
    meta: { private: true },
  });
  const blob = enabled ? query.data : undefined;
  const subscribe = useCallback(
    (listener: () => void) => (blob ? subscribeToBlobUrl(blob, listener) : () => {}),
    [blob],
  );
  const getSnapshot = useCallback(() => (blob ? getBlobUrl(blob) : null), [blob]);
  const fileUrl = useSyncExternalStore(subscribe, getSnapshot, () => null);

  return {
    ...query,
    imageUrl: fileUrl ?? undefined,
  };
}
