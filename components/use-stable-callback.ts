import { useCallback, useLayoutEffect, useRef } from 'react';

/** A function whose identity never changes but that always runs the latest `fn`, so memoised children keep their props. */
export function useStableCallback<A extends unknown[], R>(
  fn: (...args: A) => R,
): (...args: A) => R {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}
