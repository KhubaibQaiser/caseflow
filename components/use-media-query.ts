import { useMemo, useSyncExternalStore } from 'react';

export const subscribeMedia = (query: string) => (notify: () => void) => {
  const mq = window.matchMedia(query);
  mq.addEventListener('change', notify);
  return () => mq.removeEventListener('change', notify);
};

export const readMedia = (query: string) => window.matchMedia(query).matches;

/** A media query's live answer. The server can't know, so `server` is what it renders until hydration. */
export function useMediaQuery(query: string, server: boolean): boolean {
  // One subscribe per query: a new function each render would make React drop and re-add the listener every time.
  const subscribe = useMemo(() => subscribeMedia(query), [query]);
  return useSyncExternalStore(
    subscribe,
    () => readMedia(query),
    () => server,
  );
}
