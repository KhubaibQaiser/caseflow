import { useEffect, useRef } from 'react';

/** Focuses the summary when errors first appear and on each new failed attempt. */
export function useErrorSummary(errorCount: number, attempt?: number) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<{ has: boolean; attempt?: number }>({ has: false });

  useEffect(() => {
    const has = errorCount > 0;
    if (has && (!last.current.has || attempt !== last.current.attempt))
      ref.current?.focus();
    last.current = { has, attempt };
  }, [errorCount, attempt]);

  return ref;
}
