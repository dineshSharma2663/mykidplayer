import { useCallback, useSyncExternalStore } from 'react';

interface Readable<S> {
  subscribe(listener: () => void): () => void;
  getSnapshot(): S;
}

/** Subscribes a component to a service's state. */
export function useStore<S>(store: Readable<S>): S {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

/** Subscribes to one value only, so the component re-renders only when that value changes. */
export function useStoreValue<S, V>(store: Readable<S>, select: (s: S) => V): V {
  const get = useCallback(() => select(store.getSnapshot()), [store, select]);
  return useSyncExternalStore(store.subscribe, get, get);
}
